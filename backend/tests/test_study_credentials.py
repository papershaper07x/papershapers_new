import base64
import json
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from backend.app import main
from backend.app.config import Settings
from backend.app.database import Database
from backend.app.llm_router import LLMRouter
from backend.app.schemas import StudyPaperRequest
from backend.app.study_credentials import PersonalGeminiError, credential_version, load_credential, save_credential
from backend.app.study_jobs import enqueue, job_status, run_next
from backend.app.study_quota import reserve_generation


class StudyCredentialTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.db = Database(Path(directory) / "study.db")
        self.db.initialize()
        self.settings = replace(Settings.from_env(), study_personal_gemini_enabled=True,
            study_credential_keys=(base64.b64encode(b"a" * 32).decode(),), shared_secret="test-service",
            provider_order=("gemini", "groq"), gemini_api_keys=("operator-key",), allow_mock_fallback=True, llm_enabled=True)
        self.key = "synthetic-credential-do-not-echo"

    async def test_personal_board_submission_uses_only_the_selected_credential(self):
        save_credential(self.db, self.settings, "alice", self.key)
        request = StudyPaperRequest(user_id="alice", grade="10", mode="board-mock", subject="Mathematics")
        router = LLMRouter(self.settings)
        with patch("backend.app.board_mock.sources", return_value={}):
            job = enqueue(self.db, router, request, personal_gemini=True)
        async def inspect_route(database, selected, brief, *, job_id):
            self.assertEqual(job_id, job["id"])
            self.assertEqual(brief.paper_size, "full")
            self.assertEqual(selected.settings.provider_order, ("gemini",))
            self.assertEqual(selected.personal_gemini_key(), self.key)
        with patch("backend.app.study_jobs.generate_paper", side_effect=inspect_route) as generate:
            await run_next(self.db, router)
            generate.assert_awaited_once()
        self.assertNotEqual(job_status(self.db, job["id"], "alice")["status"], "failed")

    def test_encrypted_storage_survives_reopen_and_is_bound_to_owner(self):
        save_credential(self.db, self.settings, "alice", self.key)
        reopened = Database(self.db.path)
        version = credential_version(reopened, "alice")
        with reopened.connect() as db:
            stored = db.execute("SELECT ciphertext FROM study_gemini_credentials WHERE user_id = 'alice'").fetchone()["ciphertext"]
            self.assertNotIn(self.key.encode(), base64.b64decode(stored))
            db.execute("INSERT INTO study_gemini_credentials VALUES (?, ?, ?)", ("bob", version, stored))
        new_master = base64.b64encode(b"b" * 32).decode()
        rotated = replace(self.settings, study_credential_keys=(new_master, *self.settings.study_credential_keys))
        self.assertEqual(load_credential(reopened, rotated, "alice", version), self.key)
        new_only = replace(self.settings, study_credential_keys=(new_master,))
        self.assertEqual(credential_version(reopened, "alice"), version)
        self.assertEqual(load_credential(reopened, new_only, "alice", version), self.key)
        with self.assertRaises(PersonalGeminiError):
            load_credential(reopened, rotated, "bob", version)

    def test_service_routes_are_write_only_and_never_echo_bad_input(self):
        client = TestClient(main.app)
        path = "/v1/study/gemini-credential?user_id=alice"
        headers = {"X-Backend-Secret": "test-service"}
        with patch.object(main, "settings", self.settings), patch.object(main, "database", self.db):
            self.assertEqual(client.put(path, json={"key": self.key}).status_code, 401)
            bad = client.put(path, json={"key": [self.key]}, headers=headers)
            self.assertEqual(bad.status_code, 422)
            self.assertNotIn(self.key, bad.text)
            self.assertEqual(client.put(path, json={"key": self.key}, headers=headers).json(), {"connected": True})
            self.assertEqual(client.get(path, headers=headers).json(), {"connected": True})
            self.assertEqual(client.get(path.replace("alice", "bob"), headers=headers).json(), {"connected": False})
            self.assertEqual(client.delete(path, headers=headers).json(), {"connected": False})
            self.assertIsNone(credential_version(self.db, "alice"))
        with patch.object(main, "settings", replace(self.settings, study_personal_gemini_enabled=False)):
            self.assertEqual(client.get(path, headers=headers).status_code, 404)

    async def test_worker_rejects_replaced_versions_and_never_falls_back(self):
        save_credential(self.db, self.settings, "alice", self.key)
        request = StudyPaperRequest(user_id="alice", grade="10", subject="Science", chapters=["Electricity"])
        version = credential_version(self.db, "alice")
        old_job = reserve_generation(self.db, request, queued=True, credential_version=version)
        save_credential(self.db, self.settings, "alice", "new-synthetic-credential")
        current_job = reserve_generation(self.db, request, queued=True, credential_version=credential_version(self.db, "alice"))
        self.assertNotEqual(old_job, current_job)
        router = LLMRouter(self.settings)
        upstream_request = httpx.Request("POST", "https://example.test")
        rejection = httpx.HTTPStatusError("private provider body", request=upstream_request, response=httpx.Response(429))
        transport = AsyncMock(side_effect=rejection)

        async def generate(_db, job_router, _request, *, job_id):
            self.assertEqual(job_id, current_job)
            await job_router.for_paper(10).generate_json(system="s", prompt="curriculum", fallback={})

        with patch("backend.app.study_jobs.generate_paper", side_effect=generate), patch.object(LLMRouter, "_request_provider", transport):
            self.assertTrue(await run_next(self.db, router))
            transport.assert_not_awaited()
            self.assertTrue(await run_next(self.db, router))
            transport.assert_awaited_once_with("gemini", "s", "curriculum", "new-synthetic-credential")
        self.assertIn("removed or replaced", job_status(self.db, old_job, "alice")["error"])
        self.assertIn("rate limit", job_status(self.db, current_job, "alice")["error"])
        self.assertIsNone(job_status(self.db, current_job, "bob"))
        with self.db.connect() as db:
            record = db.execute("SELECT paper_json FROM generated_papers WHERE id = ?", (current_job,)).fetchone()["paper_json"]
        self.assertNotIn("synthetic-credential", record)
        self.assertNotIn("private provider body", record)
        self.assertNotEqual(json.loads(record)["credential_version"], version)
