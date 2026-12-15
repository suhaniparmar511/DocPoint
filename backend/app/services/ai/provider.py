import json
import logging
import re
import time
from typing import Any

from fastapi import HTTPException, status

from app.config.settings import get_settings

logger = logging.getLogger("docpoint.ai")


class AIConfigurationError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=detail)


class AIProviderError(HTTPException):
    def __init__(self, detail: str, status_code: int = status.HTTP_502_BAD_GATEWAY):
        super().__init__(status_code=status_code, detail=detail)


def _strip_markdown_fences(raw_text: str) -> str:
    cleaned = (raw_text or "").strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, re.IGNORECASE)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    cleaned = _strip_markdown_fences(raw_text)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        parsed = json.loads(cleaned[start : end + 1])
        if isinstance(parsed, dict):
            return parsed
    raise json.JSONDecodeError("No JSON object found", cleaned, 0)


class AIProviderClient:
    """Configurable Gemini (Interactions API) / OpenAI client with retries, timeouts, and embeddings."""

    def __init__(self):
        self.settings = get_settings()
        self.provider = (self.settings.AI_PROVIDER or "gemini").strip().lower()

        if self.provider == "gemini":
            if not self.settings.GEMINI_API_KEY:
                raise AIConfigurationError(
                    "AI provider is set to 'gemini', but GEMINI_API_KEY is missing in backend/.env."
                )
            self.model = self.settings.resolved_gemini_model
            self.embedding_model = self.settings.GEMINI_EMBEDDING_MODEL or "gemini-embedding-001"
            self.api_method = "interactions"
        elif self.provider == "openai":
            if not self.settings.OPENAI_API_KEY:
                raise AIConfigurationError(
                    "AI provider is set to 'openai', but OPENAI_API_KEY is missing in backend/.env."
                )
            self.model = (self.settings.OPENAI_MODEL or self.settings.AI_MODEL or "gpt-4o-mini").strip()
            self.embedding_model = "text-embedding-3-small"
            self.api_method = "chat.completions"
        else:
            raise AIConfigurationError(
                f"Unsupported AI_PROVIDER '{self.provider}'. Use 'gemini' or 'openai'."
            )

    def _classify_and_raise(self, exc: Exception) -> None:
        msg = str(exc)
        lower = msg.lower()
        if "api_key_invalid" in lower or "invalid api key" in lower or "permission_denied" in lower or "401" in lower or "403" in lower:
            raise AIProviderError(
                f"Invalid or unauthorized {self.provider.upper()} API key. Please verify your key in backend/.env.",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )
        if "not_found" in lower or "404" in lower or "is not found" in lower:
            raise AIProviderError(
                f"Configured AI model '{self.model}' is unavailable for your {self.provider.upper()} account.",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )
        if "resource_exhausted" in lower or "quota" in lower or "rate limit" in lower or "429" in lower:
            raise AIProviderError(
                f"{self.provider.upper()} quota or rate limit exceeded. Please retry in a moment.",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        if "timeout" in lower or "timed out" in lower or "connect" in lower:
            raise AIProviderError(
                f"Network timeout while contacting {self.provider.upper()} API.",
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            )
        raise AIProviderError(
            f"{self.provider.upper()} request failed: {msg[:240]}",
            status_code=status.HTTP_502_BAD_GATEWAY,
        )

    def _is_retryable(self, exc: Exception) -> bool:
        lower = str(exc).lower()
        non_retryable = (
            "api_key_invalid",
            "invalid api key",
            "permission_denied",
            "not_found",
            "404",
            "401",
            "403",
            "badrequest",
            "400",
        )
        return not any(tok in lower for tok in non_retryable)

    def _call_gemini(
        self, system_prompt: str, user_prompt: str
    ) -> tuple[str, dict[str, int]]:
        from google import genai

        client = genai.Client(api_key=self.settings.GEMINI_API_KEY)
        interaction = client.interactions.create(
            model=self.model,
            system_instruction=system_prompt,
            input=user_prompt,
            store=False,
            timeout=float(self.settings.AI_TIMEOUT_SECONDS),
        )
        text = (getattr(interaction, "output_text", None) or "").strip()
        usage: dict[str, int] = {}
        u = getattr(interaction, "usage", None)
        if u is not None:
            usage = {
                "prompt_tokens": int(getattr(u, "total_input_tokens", 0) or 0),
                "completion_tokens": int(getattr(u, "total_output_tokens", 0) or 0),
                "total_tokens": int(getattr(u, "total_tokens", 0) or 0),
            }
        return text, usage

    def _call_openai(
        self, system_prompt: str, user_prompt: str, json_mode: bool = False
    ) -> tuple[str, dict[str, int]]:
        from openai import OpenAI

        client = OpenAI(
            api_key=self.settings.OPENAI_API_KEY,
            timeout=self.settings.AI_TIMEOUT_SECONDS,
        )
        kwargs: dict[str, Any] = {
            "model": self.model,
            "temperature": 0.2,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}

        response = client.chat.completions.create(**kwargs)
        text = (response.choices[0].message.content or "").strip()
        usage: dict[str, int] = {}
        if getattr(response, "usage", None):
            usage = {
                "prompt_tokens": int(response.usage.prompt_tokens or 0),
                "completion_tokens": int(response.usage.completion_tokens or 0),
                "total_tokens": int(response.usage.total_tokens or 0),
            }
        return text, usage

    def generate(
        self, system_prompt: str, user_prompt: str, json_mode: bool = False, retries: int = 2
    ) -> tuple[str, dict[str, int]]:
        last_exc: Exception | None = None
        for attempt in range(retries + 1):
            try:
                if self.provider == "gemini":
                    return self._call_gemini(system_prompt, user_prompt)
                return self._call_openai(system_prompt, user_prompt, json_mode=json_mode)
            except (AIConfigurationError, AIProviderError):
                raise
            except Exception as exc:
                last_exc = exc
                logger.warning(
                    "AI provider '%s' model '%s' attempt %d failed: %s",
                    self.provider,
                    self.model,
                    attempt + 1,
                    type(exc).__name__,
                )
                if not self._is_retryable(exc) or attempt >= retries:
                    self._classify_and_raise(exc)
                time.sleep(1.2 * (attempt + 1))

        if last_exc:
            self._classify_and_raise(last_exc)
        raise AIProviderError("AI service request failed.")

    def generate_json(
        self, system_prompt: str, user_prompt: str
    ) -> tuple[dict[str, Any], dict[str, int]]:
        raw_text, usage = self.generate(system_prompt, user_prompt, json_mode=True)
        try:
            return _extract_json_object(raw_text), usage
        except json.JSONDecodeError:
            # Controlled single repair attempt for malformed JSON
            repair_prompt = (
                "Convert the following malformed output into a single valid JSON object. "
                "Do not add any commentary or markdown fences.\n\n"
                f"{raw_text[:8000]}"
            )
            repaired_text, repair_usage = self.generate(
                "You are a strict JSON formatter. Output valid JSON only.",
                repair_prompt,
                json_mode=True,
                retries=0,
            )
            merged_usage = {
                k: int(usage.get(k, 0)) + int(repair_usage.get(k, 0))
                for k in ("prompt_tokens", "completion_tokens", "total_tokens")
            }
            try:
                return _extract_json_object(repaired_text), merged_usage
            except json.JSONDecodeError:
                raise AIProviderError(
                    "AI provider returned malformed structured output that could not be repaired.",
                    status_code=status.HTTP_502_BAD_GATEWAY,
                )

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Generate dense vector embeddings for document chunks or queries."""
        if not texts:
            return []
        try:
            if self.provider == "gemini":
                from google import genai

                client = genai.Client(api_key=self.settings.GEMINI_API_KEY)
                vectors: list[list[float]] = []
                # Batch in groups of 20
                for i in range(0, len(texts), 20):
                    batch = texts[i : i + 20]
                    res = client.models.embed_content(
                        model=self.embedding_model,
                        contents=batch,
                    )
                    for emb in res.embeddings:
                        vectors.append(list(emb.values))
                return vectors

            from openai import OpenAI

            client = OpenAI(
                api_key=self.settings.OPENAI_API_KEY,
                timeout=self.settings.AI_TIMEOUT_SECONDS,
            )
            res = client.embeddings.create(model=self.embedding_model, input=texts)
            return [list(item.embedding) for item in res.data]
        except Exception as exc:
            logger.warning("Embedding generation failed (%s): %s", self.provider, type(exc).__name__)
            raise AIProviderError(f"Embedding generation failed: {exc}")
