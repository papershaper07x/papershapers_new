"""Bounded paper work: output-aware batches, partial acceptance and progress."""
import json
import re
from contextvars import ContextVar

job_claim: ContextVar[str | None] = ContextVar("study_job_claim", default=None)


def output_estimate(slot):
    tokens = {"mcq": 150, "assertion-reason": 220, "very-short-answer": 200,
              "short-answer": 350, "long-answer": 600, "case-study": 750}.get(slot.get("type"), 350)
    return tokens + (450 if slot.get("choice") else 0) + (180 if slot.get("part_choice") else 0)


def batches(slots, target=4500, max_questions=16):
    result, group, cost = [], [], 0
    for slot in slots:
        estimate = output_estimate(slot)
        if group and (cost + estimate > target or len(group) >= max_questions):
            result.append(group)
            group, cost = [], 0
        group.append(slot)
        cost += estimate
    if group:
        result.append(group)
    return result


def sample(text, limit):
    if len(text) <= limit:
        return text
    # Preserve both ends and intervening topics rather than clipping to an intro.
    width = max(1, (limit - 15) // 3)
    return "\n…\n".join(text[start:start + width] for start in (0, max(0, len(text) // 2 - width // 2), max(0, len(text) - width)))


def batch_context(context, slots, limit=6500):
    chapters = {slot["chapter"] for slot in slots}
    pieces = re.split(r"(?=Chapter: )", context)
    selected = [piece for piece in pieces if any(piece.startswith(f"Chapter: {chapter}\n") for chapter in chapters)]
    if not selected:
        return sample(context, limit)
    return "\n\n".join(sample(piece, max(200, limit // len(selected) - 2)) for piece in selected)


def collect(candidate, slots, accepted, validate):
    """A bad slot never invalidates other independently checked questions."""
    rows = candidate.get("questions", [])
    if not isinstance(rows, list):
        rows = []
    valid, errors = [], {}
    seen = {" ".join(q["text"].casefold().split()) for q in accepted.values()}
    for slot in slots:
        matches = [row for row in rows if isinstance(row, dict) and row.get("id") == slot["id"]]
        try:
            if len(matches) != 1:
                raise ValueError("Return this assigned ID exactly once")
            question = {**matches[0], **slot}
            local_seen = set(seen)
            validate(question, slot, local_seen)
            seen = local_seen
            valid.append(question)
        except (ValueError, TypeError, KeyError) as error:
            errors[slot["id"]] = str(error)[:160]
    return {"questions": valid, "errors": errors}


def progress(database, job_id, stage, completed, total, calls):
    if database is None or job_id is None:
        return
    with database.connect() as db:
        claim = job_claim.get() or "direct-running"
        row = db.execute("SELECT paper_json FROM generated_papers WHERE id = ? AND status = ?", (job_id, claim)).fetchone()
        if row:
            envelope = json.loads(row["paper_json"])
            envelope["progress"] = {"stage": stage, "completed_questions": completed, "total_questions": total, "provider_calls": calls}
            db.execute("UPDATE generated_papers SET paper_json = ? WHERE id = ? AND status = ?", (json.dumps(envelope), job_id, claim))
