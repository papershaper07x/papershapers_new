from __future__ import annotations

import json
import asyncio
import logging
import re
import time
from dataclasses import dataclass, replace
from collections.abc import Callable
from typing import Any

import httpx

from .config import Settings
from .database import Database
from .generation import job_claim
from .llm_budget import BudgetExhaustedError, reserve_provider_call
from .observability import event, elapsed
from .study_credentials import PersonalGeminiError

LOG = logging.getLogger("paper_backend.llm")
PROVIDERS = ("gemini", "groq", "nvidia", "openrouter", "cloudflare")


@dataclass
class ProviderPacing:
    lock: asyncio.Lock
    last_started: float | None = None
    cooldown_until: float = 0.0


@dataclass
class RunBudget:
    limit: int
    used: int = 0
    job_id: str | None = None


class GenerationUnavailableError(RuntimeError):
    """Raised when a real model is required but none can return a usable response."""


class GenerationConfigurationError(GenerationUnavailableError):
    """Invalid local configuration/persistence; rotating keys cannot fix it."""


class ProviderBusy(GenerationUnavailableError):
    """Provider rate limit or an active cooldown."""


class ProviderOutputLimit(GenerationUnavailableError):
    """The provider stopped before completing its output."""


@dataclass
class GenerationResult:
    value: dict[str, Any]
    provider: str
    attempts: list[str]


def _extract_json(text: str, *, list_key: str | None = None) -> dict[str, Any]:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.I)
    try:
        value = json.loads(cleaned)
    except json.JSONDecodeError:
        start, end = cleaned.find("{"), cleaned.rfind("}")
        if start < 0 or end <= start:
            raise ValueError("provider did not return a JSON object")
        value = json.loads(cleaned[start : end + 1])
    if list_key and isinstance(value, list):
        value = {list_key: value}
    if not isinstance(value, dict):
        raise ValueError("provider returned JSON that is not an object")
    return value


class LLMRouter:
    def __init__(self, settings: Settings):
        self.settings = settings
        self._key_cursors = dict.fromkeys(PROVIDERS, 0)
        self._disabled_keys = {provider: set() for provider in PROVIDERS}
        self._groq_pacing = ProviderPacing(asyncio.Lock())
        self.run_budget: RunBudget | None = None
        self.personal_gemini_key: Callable[[], str] | None = None

    def with_settings(self, **changes) -> "LLMRouter":
        """Workload-specific settings retain process-wide key/pacing state."""
        child = LLMRouter(replace(self.settings, **changes))
        child._key_cursors = self._key_cursors
        child._disabled_keys = self._disabled_keys
        child._groq_pacing = self._groq_pacing
        child.run_budget = self.run_budget
        child.personal_gemini_key = self.personal_gemini_key
        return child

    def for_personal_gemini(self, load_key: Callable[[], str], version: str) -> "LLMRouter":
        child = LLMRouter(replace(self.settings, provider_order=("gemini",), allow_mock_fallback=False,
            study_generation_cache_version=f"personal:{version}:{self.settings.gemini_model}:{self.settings.study_generation_cache_version}"))
        child.personal_gemini_key = load_key
        return child

    def for_paper(self, limit: int, *, output_tokens: int = 6144, job_id: str | None = None) -> "LLMRouter":
        child = self.with_settings(llm_max_output_tokens=min(output_tokens, self.settings.llm_max_output_tokens))
        child.run_budget = RunBudget(limit, job_id=job_id)
        return child

    @property
    def _groq_last_started(self):
        return self._groq_pacing.last_started

    async def generate_json(self, *, system: str, prompt: str, fallback: dict[str, Any], transform: Callable[[dict[str, Any]], dict[str, Any]] | None = None, image_base64: str | None = None, list_key: str | None = None) -> GenerationResult:
        if not self.settings.llm_enabled:
            raise GenerationUnavailableError("AI requests are paused by the operator.")
        if len(system) + len(prompt) > self.settings.llm_max_input_chars:
            raise GenerationUnavailableError("This request is too large for AI review. Shorten the responses and try again.")
        if self.settings.llm_max_output_tokens <= 0 or self.settings.llm_max_attempts <= 0:
            raise GenerationUnavailableError("AI requests are paused by the operator.")
        # Per invocation, including key rotation and provider fallback.
        remaining = [self.settings.llm_max_attempts]
        attempts: list[str] = []
        rate_limited = False
        output_limited = False
        for provider_index, provider in enumerate(self.settings.provider_order):
            if remaining[0] == 0:
                break
            if image_base64 and provider != "gemini":
                continue
            try:
                feedback = next((item.removeprefix("validation:") for item in reversed(attempts) if item.startswith("validation:")), None)
                provider_prompt = prompt + (f"\nValidation feedback from the previous response: {feedback}. Return a corrected complete JSON response for exactly the assigned slots." if feedback else "")
                # Reserve a chance for another configured vendor instead of
                # spending the entire retry budget on one vendor's key ring.
                later = self.settings.provider_order[provider_index + 1:]
                has_alternative = not image_base64 and any(getattr(self.settings, f"{p}_api_keys", ()) for p in later)
                key_limit = max(1, remaining[0] - 1) if has_alternative else None
                if provider == "gemini":
                    result = await self._generate_with_key_ring("gemini", system, provider_prompt, attempts, transform, remaining, image_base64, key_limit, list_key=list_key)
                elif provider in PROVIDERS:
                    result = await self._generate_with_key_ring(provider, system, provider_prompt, attempts, transform, remaining, key_limit=key_limit, list_key=list_key)
                elif provider == "mock":
                    if self.settings.allow_mock_fallback:
                        result = GenerationResult(fallback, "mock", attempts)
                    else:
                        attempts.append("mock:disabled")
                        continue
                else:
                    attempts.append(f"{provider}:unknown")
                    continue
                if transform is not None and provider == "mock":
                    result.value = transform(result.value)
                return result
            except (GenerationConfigurationError, PersonalGeminiError):
                raise
            except BudgetExhaustedError as error:
                raise GenerationUnavailableError(str(error)) from error
            except ProviderBusy:
                rate_limited = True
                attempts.append(f"{provider}:rate-limited")
            except ProviderOutputLimit:
                output_limited = True
                attempts.append(f"{provider}:output-limit")
            except Exception as error:
                attempts.append(f"{provider}:{type(error).__name__}")
                LOG.warning("LLM provider %s unavailable: %s", provider, type(error).__name__)
        if self.settings.allow_mock_fallback:
            return GenerationResult(fallback, "mock", attempts)
        if output_limited:
            raise ProviderOutputLimit("The provider reached its output limit.")
        if rate_limited:
            raise ProviderBusy("AI provider capacity is temporarily limited. Try again later.")
        raise GenerationUnavailableError("No configured language model could return a valid structured response. Check the provider keys, quota, and model names, then try again.")

    async def _generate_with_key_ring(self, provider: str, system: str, prompt: str, attempts: list[str], transform: Callable[[dict[str, Any]], dict[str, Any]] | None = None, remaining: list[int] | None = None, image_base64: str | None = None, key_limit: int | None = None, list_key: str | None = None) -> GenerationResult:
        personal = self.personal_gemini_key if provider == "gemini" else None
        keys = (None,) if personal else getattr(self.settings, f"{provider}_api_keys")
        if not keys:
            raise RuntimeError("provider key is not configured")
        start = self._key_cursors[provider] % len(keys)
        available = [(start + offset) % len(keys) for offset in range(len(keys)) if (start + offset) % len(keys) not in self._disabled_keys[provider]]
        for index in available[:key_limit] if key_limit is not None else available:
            if remaining is not None:
                if remaining[0] <= 0:
                    break
                remaining[0] -= 1
            started = time.perf_counter()
            try:
                key = personal() if personal else keys[index]
                response = await self._request_provider(provider, system, prompt, key, image_base64=image_base64) if image_base64 else await self._request_provider(provider, system, prompt, key)
                value = _extract_json(response, list_key=list_key)
                try:
                    validated = transform(value) if transform is not None else value
                except ValueError as error:
                    # Transform errors are our bounded schema checks, not raw
                    # provider text. Give the next attempt an actionable repair.
                    feedback = str(error)[:160]
                    attempts.append("validation:" + feedback)
                    LOG.warning("Structured response rejected: %s", feedback)
                    prompt += f"\nValidation feedback: {feedback}. Correct the response for the assigned slots."
                    raise
                result = GenerationResult(validated, provider, attempts)
                self._key_cursors[provider] = index
                event("llm.attempt", operation="structured-generation", provider=provider, outcome="completed", duration_ms=elapsed(started))
                return result
            except (GenerationConfigurationError, PersonalGeminiError):
                raise
            except ProviderBusy:
                if remaining is not None:
                    remaining[0] += 1  # A cooling provider made no outbound request.
                raise
            except ProviderOutputLimit:
                event("llm.attempt", operation="structured-generation", provider=provider, outcome="failed", duration_ms=elapsed(started))
                raise
            except BudgetExhaustedError:
                event("llm.attempt", operation="structured-generation", provider=provider, outcome="blocked", duration_ms=elapsed(started))
                raise
            except Exception as error:
                self._key_cursors[provider] = (index + 1) % len(keys)
                event("llm.attempt", operation="structured-generation", provider=provider, outcome="failed", duration_ms=elapsed(started))
                # Store only ordinal/error class; never log or return a credential.
                attempts.append(f"{provider}:key-{index + 1}:{type(error).__name__}")
                LOG.warning("%s key slot %d unavailable: %s", provider.title(), index + 1, type(error).__name__)
                if isinstance(error, httpx.HTTPStatusError):
                    LOG.warning("%s request rejected with HTTP %d", provider.title(), error.response.status_code)
                    code = error.response.status_code
                    if personal and code in {400, 401, 403, 404, 429}:
                        message = {
                            400: "Gemini rejected the request. Check your key and project in Google AI Studio.",
                            401: "Gemini rejected your key. Replace it in Study settings.",
                            403: "Your Gemini project does not have access. Check its permissions and eligibility in Google AI Studio.",
                            404: "The configured Gemini model is unavailable to your project.",
                            429: "Your Gemini project reached a rate limit. Check its usage in Google AI Studio before retrying.",
                        }[code]
                        raise PersonalGeminiError(message) from None
                    if code in {401, 403}:
                        self._disabled_keys[provider].add(index)
                    if provider == "groq" and code == 429:
                        try:
                            delay = float(error.response.headers.get("retry-after", "0"))
                            if 0 < delay < float("inf"):
                                self._groq_pacing.cooldown_until = max(self._groq_pacing.cooldown_until, time.monotonic() + min(delay, 3600))
                        except ValueError:
                            pass
                    if code == 429 and provider in {"groq", "openrouter"}:
                        raise ProviderBusy("Provider quota reached.") from None
                    if code == 429:
                        attempts.append(f"{provider}:rate-limited")
        if f"{provider}:rate-limited" in attempts:
            raise ProviderBusy("Provider quota reached.")
        raise GenerationUnavailableError(f"Every configured {provider.title()} key failed to return valid structured JSON.")

    async def _request_provider(self, provider: str, system: str, prompt: str, api_key: str, image_base64: str | None = None) -> str:
        if provider == "openrouter":
            model = self.settings.openrouter_model
            if not re.fullmatch(r"[a-z0-9._-]+/[A-Za-z0-9._:-]+", model) or (self.settings.openrouter_free_only and not model.endswith(":free")):
                raise GenerationConfigurationError("Set OPENROUTER_MODEL to an explicit :free model, or deliberately disable OPENROUTER_FREE_ONLY for paid use.")
        if provider == "cloudflare" and (not re.fullmatch(r"[a-fA-F0-9]{32}", self.settings.cloudflare_account_id) or not re.fullmatch(r"@cf/[A-Za-z0-9._/-]+", self.settings.cloudflare_model)):
            raise GenerationConfigurationError("Configure a valid CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_MODEL.")
        if provider == "groq":
            await self._wait_for_groq_window()
        try:
            if self.run_budget and self.run_budget.used >= self.run_budget.limit:
                raise BudgetExhaustedError("This paper reached its bounded AI attempt limit. Accepted questions were checkpointed; retry to resume.", scope="paper")
            used = reserve_provider_call(Database(self.settings.db_path, self.settings.database_url),
                self.settings.llm_daily_call_limit, self.settings.llm_monthly_call_limit,
                job_id=self.run_budget.job_id if self.run_budget else None,
                claim=job_claim.get() or "direct-running", paper_limit=self.run_budget.limit if self.run_budget else 0)
            if self.run_budget:
                self.run_budget.used = used or self.run_budget.used + 1
        except Exception as error:
            if getattr(error, "sqlstate", None) in {"42P01", "42501"}:
                raise GenerationConfigurationError("The AI budget table or runtime grants are missing. Apply migration 0008_llm_budget with the database owner and grant the backend SELECT/INSERT/UPDATE.") from error
            raise
        if provider == "gemini":
            return await self._gemini(system, prompt, api_key, image_base64=image_base64) if image_base64 else await self._gemini(system, prompt, api_key)
        if provider == "groq":
            extra = None
            if self.run_budget and self.run_budget.job_id:
                if self.settings.groq_model in {"openai/gpt-oss-20b", "openai/gpt-oss-120b"}:
                    extra = {"reasoning_effort": "low"}
                elif self.settings.groq_model == "qwen/qwen3.8-27b":
                    extra = {"reasoning_effort": "none"}
            return await self._openai_compatible("https://api.groq.com/openai/v1/chat/completions", self.settings.groq_model, system, prompt, api_key, reasoning_format="hidden", max_completion_tokens=self.settings.llm_max_output_tokens, extra_payload=extra)
        if provider == "nvidia":
            extra = None
            if self.run_budget and self.run_budget.job_id and self.settings.nvidia_model == "nvidia/nemotron-3.5-lightning-30b-a3b":
                extra = {"chat_template_kwargs": {"enable_thinking": False}}
            return await self._openai_compatible("https://integrate.api.nvidia.com/v1/chat/completions", self.settings.nvidia_model, system, prompt, api_key, extra_payload=extra)
        if provider == "openrouter":
            return await self._openai_compatible("https://openrouter.ai/api/v1/chat/completions", self.settings.openrouter_model, system, prompt, api_key, provider="openrouter", extra_payload={"provider": {"data_collection": "deny", "require_parameters": True, **({"max_price": {"prompt": 0, "completion": 0, "request": 0, "image": 0}} if self.settings.openrouter_free_only else {})}})
        if provider == "cloudflare":
            return await self._cloudflare(system, prompt, api_key)
        raise RuntimeError("unknown provider")

    async def _wait_for_groq_window(self) -> None:
        # Free-tier token throughput is shared by an organisation, not an API
        # key. Keep batches apart instead of rotating rapidly through keys.
        async with self._groq_pacing.lock:
            state = self._groq_pacing
            if state.cooldown_until - time.monotonic() > 15:
                raise ProviderBusy("Provider cooldown is active.")
            next_start = max(state.cooldown_until, (state.last_started + self.settings.groq_min_interval_seconds) if state.last_started is not None else 0)
            delay = next_start - time.monotonic()
            if delay > 0:
                await asyncio.sleep(delay)
            state.last_started = time.monotonic()

    async def provider_status(self) -> dict[str, Any]:
        status: dict[str, Any] = {
            "order": list(self.settings.provider_order),
            "allow_mock_fallback": self.settings.allow_mock_fallback,
            "gemini": {"configured": bool(self.settings.gemini_api_keys), "key_count": len(self.settings.gemini_api_keys), "model": self.settings.gemini_model},
            "groq": {"configured": bool(self.settings.groq_api_keys), "key_count": len(self.settings.groq_api_keys), "model": self.settings.groq_model},
            "nvidia": {"configured": bool(self.settings.nvidia_api_keys), "key_count": len(self.settings.nvidia_api_keys), "model": self.settings.nvidia_model},
            "mock": {"configured": True},
            "openrouter": {"configured": bool(self.settings.openrouter_api_keys and self.settings.openrouter_model), "model": self.settings.openrouter_model, "free_only": self.settings.openrouter_free_only},
            "cloudflare": {"configured": bool(self.settings.cloudflare_api_keys and self.settings.cloudflare_account_id), "model": self.settings.cloudflare_model},
        }
        return status

    async def _gemini(self, system: str, prompt: str, api_key: str, image_base64: str | None = None) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.settings.gemini_model}:generateContent"
        parts = [{"text": prompt}]
        if image_base64:
            parts.append({"inline_data": {"mime_type": "image/webp", "data": image_base64}})
        generation_config = {"responseMimeType": "application/json", "maxOutputTokens": self.settings.llm_max_output_tokens}
        if self.settings.gemini_model.startswith("gemini-2.5-flash"):
            # Thinking consumes the same output budget as the JSON answer.
            # Reserve most tokens for complete question/subpart structures.
            generation_config["thinkingConfig"] = {"thinkingBudget": min(self.settings.gemini_thinking_budget, self.settings.llm_max_output_tokens // 4)}
            generation_config["temperature"] = 0.2
        elif self.settings.gemini_model in {"gemini-3.6-flash", "gemini-3.8-flash"}:
            generation_config["thinkingConfig"] = {"thinkingLevel": "LOW"}
        async with httpx.AsyncClient(timeout=self.settings.timeout_seconds) as client:
            response = await client.post(url, headers={"x-goog-api-key": api_key, "Content-Type": "application/json"}, json={
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": "user", "parts": parts}],
                "generationConfig": generation_config,
            })
            response.raise_for_status()
            data = response.json()
            usage = data.get("usageMetadata") or {}
            event("llm.usage", operation="structured-generation", provider="gemini", input_tokens=usage.get("promptTokenCount"), output_tokens=usage.get("candidatesTokenCount"), total_tokens=usage.get("totalTokenCount"))
            candidate = data["candidates"][0]
            if candidate.get("finishReason") == "MAX_TOKENS":
                raise ProviderOutputLimit("Gemini reached its output limit.")
            parts = candidate["content"]["parts"]
            return "".join(part.get("text", "") for part in parts if not part.get("thought"))

    async def _cloudflare(self, system: str, prompt: str, api_key: str) -> str:
        url = f"https://api.cloudflare.com/client/v4/accounts/{self.settings.cloudflare_account_id}/ai/run/{self.settings.cloudflare_model}"
        payload = {"messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}], "max_tokens": self.settings.llm_max_output_tokens, "temperature": 0.2, "response_format": {"type": "json_object"}}
        async with httpx.AsyncClient(timeout=self.settings.timeout_seconds) as client:
            response = await client.post(url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=payload)
            response.raise_for_status()
            data = response.json()
            result = data.get("result") or {}
            content = result.get("response")
            if data.get("success") is not True or not isinstance(content, (str, dict)):
                raise ValueError("Workers AI did not return a successful text response")
            usage = result.get("usage") or {}
            event("llm.usage", operation="structured-generation", provider="cloudflare", input_tokens=usage.get("prompt_tokens"), output_tokens=usage.get("completion_tokens"), total_tokens=usage.get("total_tokens"))
            return json.dumps(content) if isinstance(content, dict) else content

    async def _openai_compatible(self, url: str, model: str, system: str, prompt: str, api_key: str, *, reasoning_format: str | None = None, max_completion_tokens: int | None = None, provider: str | None = None, extra_payload: dict | None = None) -> str:
        payload: dict[str, Any] = {
            "model": model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}],
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
        }
        if reasoning_format is not None:
            payload["reasoning_format"] = reasoning_format
        if max_completion_tokens is not None:
            payload["max_completion_tokens"] = max_completion_tokens
        else:
            payload["max_tokens"] = self.settings.llm_max_output_tokens
        if extra_payload:
            payload.update(extra_payload)
        async with httpx.AsyncClient(timeout=self.settings.timeout_seconds) as client:
            response = await client.post(url, headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json=payload)
            response.raise_for_status()
            data = response.json()
            usage = data.get("usage") or {}
            event("llm.usage", operation="structured-generation", provider=provider or ("groq" if reasoning_format is not None else "nvidia"), input_tokens=usage.get("prompt_tokens"), output_tokens=usage.get("completion_tokens"), total_tokens=usage.get("total_tokens"))
            choice = data["choices"][0]
            if choice.get("finish_reason") == "length":
                raise ProviderOutputLimit("The provider reached its output limit.")
            content = choice["message"]["content"]
            if not isinstance(content, str):
                raise ValueError("provider did not return text content")
            return content
