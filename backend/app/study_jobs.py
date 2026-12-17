"""Durable generation on the API host; web requests only enqueue and poll."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import time
from datetime import UTC, datetime, timedelta

from .curriculum import validate_selection
from .database import Database
from .llm_router import LLMRouter, GenerationUnavailableError, GenerationConfigurationError, ProviderBusy
from .schemas import StudyPaperRequest
from .study import generate_paper
from .study_quota import reserve_generation
from .study_credentials import PersonalGeminiError, credential_version, load_credential
from .llm_budget import BudgetExhaustedError
from .observability import event, elapsed, request_id, valid_trace_id
from .generation import job_claim

logger = logging.getLogger(__name__)
PRACTICE_RUN_SECONDS = {"half": 420, "full": 660}
LEASE_MARGIN_SECONDS = 60
_worker_loop: asyncio.AbstractEventLoop | None = None
_worker_event: asyncio.Event | None = None


def wake_worker() -> None:
    if _worker_loop is not None and _worker_event is not None and _worker_loop.is_running():
        try:
            _worker_loop.call_soon_threadsafe(_worker_event.set)
        except RuntimeError:
            pass  # A concurrent shutdown is safe: the committed job remains durable.


def recoverable(state: str) -> bool:
    if state == "job-queued":
        return True
    prefix = "job-running:"
    lease = state.removeprefix(prefix)
    return state.startswith(prefix) and lease.isdigit() and int(lease) < int(time.time())


def enqueue(database: Database, router: LLMRouter, request: StudyPaperRequest, *, personal_gemini: bool = False) -> dict:
    version = None
    if personal_gemini:
        if not router.settings.study_personal_gemini_enabled:
            raise PersonalGeminiError("Personal Gemini generation is unavailable.")
        if request.mode == "practice" and request.focus not in {"Quick check", "Exam practice", "Weak spots"}:
            raise PersonalGeminiError("Use a standard chapter-practice goal with your personal Gemini key.")
        version = credential_version(database, request.user_id)
        if not version:
            raise PersonalGeminiError("Save a Gemini key in Study settings first.")
    if request.mode == "board-mock":
        from .board_mock import sources
        from .board_profiles import profile
        spec = profile(request.grade, request.subject, request.board, request.academic_session)
        sources(router.settings.study_curriculum_csv_path, request.grade)
        request = request.model_copy(update={"paper_size": "full", "chapters": [], "board": "CBSE", "subject": spec["label"], "focus": "Exam practice"})
    else:
        selected = validate_selection(router.settings.study_curriculum_csv_path, request.board, request.grade, request.subject, request.chapters)
        if not selected["chapters"]:
            raise ValueError("Choose at least one chapter to generate a practice paper.")
        request = request.model_copy(update={"subject": selected["subject"], "chapters": selected["chapters"]})
    job_id = reserve_generation(database, request, queued=True, credential_version=version)
    event("generation.job", operation="study.generation", outcome="queued")
    wake_worker()
    return {"id": job_id, "status": "queued"}


def recent_jobs(database: Database, user_id: str) -> list[dict]:
    since = (datetime.now(UTC) - timedelta(days=1)).isoformat()
    with database.connect() as db:
        rows = db.execute("""SELECT id, grade, subject, paper_size, status FROM generated_papers
            WHERE user_id = ? AND (status = 'job-queued' OR status LIKE 'job-running:%' OR (status = 'job-failed' AND created_at >= ?))
            ORDER BY CASE WHEN status = 'job-failed' THEN 1 ELSE 0 END, created_at DESC LIMIT 10""", (user_id, since)).fetchall()
    if any(recoverable(row["status"]) for row in rows):
        wake_worker()
    return [{**dict(row), "status": {"job-queued": "queued", "job-failed": "failed"}.get(row["status"], "generating")} for row in rows]


def job_status(database: Database, job_id: str, user_id: str) -> dict | None:
    with database.connect() as db:
        row = db.execute("SELECT status, CASE WHEN status <> 'generated' THEN paper_json END AS paper_json FROM generated_papers WHERE id = ? AND user_id = ?", (job_id, user_id)).fetchone()
    if not row:
        return None
    state = row["status"]
    if recoverable(state):
        wake_worker()
    if state == "generated":
        return {"id": job_id, "status": "ready", "paper_id": job_id}
    if state == "job-failed":
        metadata = json.loads(row["paper_json"])
        trace_id = metadata.get("trace_id")
        reference = f" Support reference: {valid_trace_id(trace_id)}." if trace_id else ""
        messages = {
            "service-configuration": "New papers are temporarily unavailable. Please try again later.",
            "provider-budget": "Paper generation has reached its limit for the site. Please try later. You can still use your saved papers.",
            "paper-budget": "This paper reached its generation limit. You can retry the same choices to resume any saved question batches.",
            "provider-unavailable": "We couldn’t prepare a complete paper this time. Try again later, or use your saved papers to keep practising.",
            "time-limit": "This paper reached its generation time limit. You can retry the same choices to resume any saved question batches.",
            "provider-busy": "The AI service reached a rate limit. Try again later with the same choices to reuse any saved question batches.",
        }
        message = messages.get(metadata.get("failure"), "We couldn’t finish this paper. Please try again.")
        if metadata.get("failure") == "personal-gemini":
            message = metadata["failure_message"]
        return {"id": job_id, "status": "failed", "error": message + " This failed request did not use your daily AI allowance." + reference}
    metadata = json.loads(row["paper_json"])
    result = {"id": job_id, "status": "queued" if state == "job-queued" else "generating"}
    if isinstance(metadata.get("progress"), dict):
        result["progress"] = metadata["progress"]
    return result


async def run_next(database: Database, router: LLMRouter) -> bool:
    now = int(time.time())
    # Compare-and-swap claims also work when the API has multiple processes.
    with database.connect() as db:
        # Paid requests may move ahead of recent free requests. After ten
        # minutes every request ranks by age, preventing free-tier starvation.
        order = "g.created_at"
        params = ()
        if os.environ.get("BILLING_ENABLED") == "true":
            order = """CASE WHEN g.created_at <= ? THEN 0
                WHEN EXISTS (SELECT 1 FROM billing_orders b WHERE b.user_id = g.user_id
                AND b.kind = 'membership' AND b.status = 'paid' AND b.expires_at > ?) THEN 1
                ELSE 2 END, g.created_at"""
            params = (datetime.fromtimestamp(now - 600, UTC).isoformat(), datetime.fromtimestamp(now, UTC).isoformat())
        rows = db.execute(f"SELECT g.id, g.status, g.paper_json, g.created_at FROM generated_papers g WHERE g.status = 'job-queued' OR (g.status LIKE 'job-running:%' AND CAST(SUBSTR(g.status, 13) AS INTEGER) < ?) ORDER BY {order} LIMIT 1", (now, *params)).fetchall()
        row = rows[0] if rows else None
        if row is None:
            return False
        brief = json.loads(row["paper_json"])["request"]
        # Board mocks also verify the questions. Include provider pacing in the run budget.
        run_seconds = 1500 if brief.get("mode") == "board-mock" else PRACTICE_RUN_SECONDS.get(brief.get("paper_size"), 420)
        claim = f"job-running:{now + run_seconds + LEASE_MARGIN_SECONDS}"
        changed = db.execute("UPDATE generated_papers SET status = ? WHERE id = ? AND status = ?", (claim, row["id"], row["status"])).rowcount
        if not changed:
            return False
    trace_token = request_id.set(valid_trace_id(json.loads(row["paper_json"]).get("trace_id")))
    claim_token = job_claim.set(claim)
    started = time.perf_counter()
    queued_at = row["created_at"]
    queued_at = datetime.fromisoformat(queued_at) if isinstance(queued_at, str) else queued_at
    event("generation.job", operation="study.generation", outcome="started", queue_ms=(datetime.now(UTC) - queued_at).total_seconds() * 1000)
    try:
        metadata = json.loads(row["paper_json"])
        request = StudyPaperRequest.model_validate(metadata["request"])
        version = metadata.get("credential_version")
        job_router = router
        if version:
            if not router.settings.study_personal_gemini_enabled or not router.settings.llm_enabled:
                raise PersonalGeminiError("Personal Gemini generation is paused.")
            if credential_version(database, request.user_id) != version:
                raise PersonalGeminiError("Your saved Gemini key was removed or replaced. Start a new paper to use the current key.")
            job_router = router.for_personal_gemini(lambda: load_credential(database, router.settings, request.user_id, version), version)
        await asyncio.wait_for(generate_paper(database, job_router, request, job_id=row["id"]), run_seconds)
        event("generation.job", operation="study.generation", outcome="completed", duration_ms=elapsed(started))
    except asyncio.CancelledError:
        event("generation.job", operation="study.generation", outcome="cancelled", duration_ms=elapsed(started))
        # Graceful restarts release the job; crashes recover after the lease.
        with database.connect() as db:
            db.execute("UPDATE generated_papers SET status = 'job-queued' WHERE id = ? AND status = ?", (row["id"], claim))
        raise
    except Exception as error:
        event("generation.job", operation="study.generation", outcome="failed", duration_ms=elapsed(started))
        with database.connect() as db:
            current = db.execute("SELECT paper_json FROM generated_papers WHERE id = ? AND status = ?", (row["id"], claim)).fetchone()
            if current is None:
                return True
            metadata = json.loads(current["paper_json"])
            metadata["failure"] = "provider-unavailable" if isinstance(error, GenerationUnavailableError) else "generation-failed"
            cause = error.__cause__
            if isinstance(error, GenerationConfigurationError):
                metadata["failure"] = "service-configuration"
            elif isinstance(cause, BudgetExhaustedError) and cause.scope in ("site", "paper"):
                metadata["failure"] = "provider-budget" if cause.scope == "site" else "paper-budget"
            elif isinstance(error, PersonalGeminiError):
                metadata.update(failure="personal-gemini", failure_message=str(error))
            elif isinstance(error, TimeoutError):
                metadata["failure"] = "time-limit"
            elif isinstance(error, ProviderBusy):
                metadata["failure"] = "provider-busy"
            db.execute("UPDATE generated_papers SET status = 'job-failed', paper_json = ? WHERE id = ? AND status = ?", (json.dumps(metadata), row["id"], claim))
    finally:
        job_claim.reset(claim_token)
        request_id.reset(trace_token)
    return True


async def worker(database: Database, router: LLMRouter) -> None:
    global _worker_loop, _worker_event
    _worker_loop = asyncio.get_running_loop()
    signal = asyncio.Event()
    _worker_event = signal
    signal.set()
    try:
        while True:
            await signal.wait()
            signal.clear()
            try:
                while await run_next(database, router):
                    pass
            except Exception as error:
                logger.warning("Generation worker unavailable (%s)", type(error).__name__)
    finally:
        if _worker_event is signal:
            _worker_event = None
            _worker_loop = None
