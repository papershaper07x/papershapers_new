import asyncio
import json
import unittest
from dataclasses import replace
from unittest.mock import AsyncMock, MagicMock, patch

import httpx

from backend.app.config import Settings
from backend.app.llm_router import GenerationConfigurationError, LLMRouter


class ProviderIntegrationTests(unittest.IsolatedAsyncioTestCase):
    def test_workers_ai_alias_and_canonical_precedence(self):
        with patch.dict("os.environ", {"WORKER_AI_CLOUDFARE": "test-alias"}, clear=True):
            self.assertEqual(Settings.from_env().cloudflare_api_keys, ("test-alias",))
            with patch.dict("os.environ", {"CLOUDFLARE_API_TOKEN": "test-canonical"}):
                self.assertEqual(Settings.from_env().cloudflare_api_keys, ("test-canonical",))

    def router(self, **changes):
        return LLMRouter(replace(Settings.from_env(), database_url=None, groq_min_interval_seconds=0, **changes))

    async def test_openrouter_alias_and_paid_model_blocked_before_budget(self):
        with patch.dict("os.environ", {"OPENROUTER_API_KEYS": "", "OPENROUTER_API_KEY": "", "OPENROUTER_KEY": "test-alias-key"}, clear=True):
            self.assertEqual(Settings.from_env().openrouter_api_keys, ("test-alias-key",))
        for model in ("openai/gpt-4o", "EXACT_CURRENT_MODEL_ID_ENDING_IN_:free"):
            router = self.router(openrouter_model=model, openrouter_free_only=True)
            with patch("backend.app.llm_router.reserve_provider_call") as reserve:
                with self.assertRaises(GenerationConfigurationError):
                    await router._request_provider("openrouter", "system", "prompt", "test-key")
                reserve.assert_not_called()

    async def test_openrouter_routes_with_privacy_and_zero_price_constraints(self):
        router = self.router(openrouter_model="test/model:free", openrouter_free_only=True)
        router._openai_compatible = AsyncMock(return_value='{"ok": true}')
        with patch("backend.app.llm_router.reserve_provider_call") as reserve:
            await router._request_provider("openrouter", "system", "prompt", "test-key")
        reserve.assert_called_once()
        options = router._openai_compatible.call_args.kwargs
        self.assertEqual(options["provider"], "openrouter")
        self.assertEqual(options["extra_payload"]["provider"]["data_collection"], "deny")
        self.assertEqual(set(options["extra_payload"]["provider"]["max_price"].values()), {0})

    async def test_workers_ai_returns_json_object_with_bounded_payload(self):
        router = self.router(cloudflare_account_id="a" * 32, llm_max_output_tokens=512)
        response = MagicMock()
        response.json.return_value = {"success": True, "result": {"response": {"ok": True}, "usage": {"prompt_tokens": 10}}}
        client = AsyncMock()
        client.post.return_value = response
        context = AsyncMock()
        context.__aenter__.return_value = client
        with patch("backend.app.llm_router.httpx.AsyncClient", return_value=context), patch("backend.app.llm_router.reserve_provider_call") as reserve:
            value = await router._request_provider("cloudflare", "system", "prompt", "test-token")
        self.assertEqual(json.loads(value), {"ok": True})
        self.assertEqual(client.post.call_args.kwargs["json"]["max_tokens"], 512)
        self.assertEqual(client.post.call_args.kwargs["json"]["response_format"], {"type": "json_object"})
        reserve.assert_called_once()

    async def test_workers_ai_failure_does_not_become_successful_content(self):
        router = self.router(cloudflare_account_id="a" * 32)
        response = MagicMock()
        response.json.return_value = {"success": False, "errors": [{"message": "private"}]}
        client = AsyncMock()
        client.post.return_value = response
        context = AsyncMock()
        context.__aenter__.return_value = client
        with patch("backend.app.llm_router.httpx.AsyncClient", return_value=context):
            with self.assertRaisesRegex(ValueError, "successful text"):
                await router._cloudflare("s", "p", "test")

    async def test_new_providers_obey_existing_attempt_ceiling_and_validation(self):
        router = self.router(provider_order=("openrouter", "cloudflare"), openrouter_api_keys=("test",), cloudflare_api_keys=("test",), llm_max_attempts=2, allow_mock_fallback=False)
        router._request_provider = AsyncMock(side_effect=['{"ok":false}', '{"ok":true}'])
        def validate(value):
            if value.get("ok") is not True:
                raise ValueError("Expected a valid result")
            return value
        result = await router.generate_json(system="s", prompt="p", fallback={}, transform=validate)
        self.assertEqual(result.provider, "cloudflare")
        self.assertEqual(router._request_provider.await_count, 2)
        self.assertIn("Validation feedback", router._request_provider.await_args_list[-1].args[2])

    async def test_review_router_shares_pacing_and_honours_retry_after(self):
        parent = self.router(provider_order=("groq",), groq_api_keys=("one", "two"), llm_max_attempts=2, allow_mock_fallback=False)
        child = parent.with_settings(llm_max_output_tokens=1024)
        self.assertIs(parent._groq_pacing, child._groq_pacing)
        request = httpx.Request("POST", "https://example.test")
        response = httpx.Response(429, headers={"Retry-After": "90"}, request=request)
        child._request_provider = AsyncMock(side_effect=httpx.HTTPStatusError("test", request=request, response=response))
        with patch("backend.app.llm_router.time.monotonic", return_value=100):
            with self.assertRaises(RuntimeError):
                await child.generate_json(system="s", prompt="p", fallback={})
        self.assertEqual(child._request_provider.await_count, 1)
        self.assertEqual(parent._groq_pacing.cooldown_until, 190)

    async def test_status_never_exposes_credentials(self):
        router = self.router(openrouter_api_keys=("private-test-key",), openrouter_model="test:free", cloudflare_api_keys=("private-test-token",), cloudflare_account_id="a" * 32)
        status = json.dumps(await router.provider_status())
        self.assertNotIn("private-test", status)
        self.assertNotIn("a" * 32, status)

    async def test_long_retry_after_skips_groq_without_spending_a_call(self):
        router = self.router(provider_order=("groq", "gemini"), groq_api_keys=("groq-test",), gemini_api_keys=("gemini-test",), allow_mock_fallback=False, llm_max_attempts=1)
        router._groq_pacing.cooldown_until = 200
        router._gemini = AsyncMock(return_value='{"ok":true}')
        with patch("backend.app.llm_router.time.monotonic", return_value=100), patch("backend.app.llm_router.reserve_provider_call") as reserve:
            result = await router.generate_json(system="s", prompt="p", fallback={})
        self.assertEqual(result.provider, "gemini")
        reserve.assert_called_once()
