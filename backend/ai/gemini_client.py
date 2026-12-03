"""Gemini API client for structured WebsiteConfig generation (HTTP via httpx)."""

from __future__ import annotations

import json
import logging
import re
from typing import Any

import httpx

from services.settings import Settings

logger = logging.getLogger(__name__)

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"

# Long generations can exceed 2 minutes on free/flash tiers.
_GEMINI_TIMEOUT = httpx.Timeout(connect=30.0, read=300.0, write=30.0, pool=30.0)

# Thinking models count reasoning toward maxOutputTokens. Keep JSON budgets high.
_DEFAULT_MAX_OUTPUT_TOKENS = 16384


class GeminiError(RuntimeError):
    """Raised when Gemini returns an unusable response."""

    def __init__(
        self,
        message: str,
        *,
        timed_out: bool = False,
        truncated: bool = False,
    ) -> None:
        super().__init__(message)
        self.timed_out = timed_out
        self.truncated = truncated


def generate_website_config_json(
    *,
    settings: Settings,
    prompt: str,
    image_base64: str | None = None,
    image_mime_type: str = "image/jpeg",
    images: list[dict[str, str]] | None = None,
    max_output_tokens: int | None = None,
    thinking_level: str | None = "LOW",
) -> dict[str, Any]:
    """
    Call Gemini and return parsed JSON.
    Optional image_base64 / images enable multimodal calls (visual QA, color recommend).
    Tests should mock this function — do not call live Gemini in unit tests.
    """
    if not settings.gemini_api_key:
        raise GeminiError("GEMINI_API_KEY is not configured")

    token_budget = (
        max_output_tokens
        if max_output_tokens is not None
        else _DEFAULT_MAX_OUTPUT_TOKENS
    )

    try:
        return _generate_once(
            settings=settings,
            prompt=prompt,
            image_base64=image_base64,
            image_mime_type=image_mime_type,
            images=images,
            token_budget=token_budget,
            thinking_level=thinking_level,
        )
    except GeminiError as exc:
        if not exc.truncated:
            raise
        # One automatic retry with more headroom for thinking + JSON.
        retry_budget = max(token_budget * 2, 32768)
        if retry_budget <= token_budget:
            raise
        logger.warning(
            "Gemini truncated at %s tokens; retrying once with %s",
            token_budget,
            retry_budget,
        )
        return _generate_once(
            settings=settings,
            prompt=prompt,
            image_base64=image_base64,
            image_mime_type=image_mime_type,
            images=images,
            token_budget=retry_budget,
            thinking_level=thinking_level,
        )


def _generate_once(
    *,
    settings: Settings,
    prompt: str,
    image_base64: str | None,
    image_mime_type: str,
    images: list[dict[str, str]] | None,
    token_budget: int,
    thinking_level: str | None,
) -> dict[str, Any]:
    url = (
        f"{GEMINI_API_BASE}/models/{settings.gemini_model}:generateContent"
        f"?key={settings.gemini_api_key}"
    )
    parts: list[dict[str, Any]] = [{"text": prompt}]
    if image_base64:
        parts.append(
            {
                "inline_data": {
                    "mime_type": image_mime_type,
                    "data": image_base64,
                }
            }
        )
    for item in images or []:
        mime = str(item.get("mime_type") or "image/jpeg")
        data = str(item.get("data") or "").strip()
        if data:
            parts.append({"inline_data": {"mime_type": mime, "data": data}})

    generation_config: dict[str, Any] = {
        "responseMimeType": "application/json",
        "maxOutputTokens": token_budget,
    }
    # Gemini 3+ uses thinkingLevel. LOW leaves room for the actual JSON payload.
    if thinking_level:
        generation_config["thinkingConfig"] = {
            "thinkingLevel": thinking_level.upper(),
        }

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": generation_config,
    }

    try:
        response = httpx.post(url, json=payload, timeout=_GEMINI_TIMEOUT)
    except httpx.TimeoutException as exc:
        raise GeminiError(
            "Gemini timed out. Wait a moment and try Generate again "
            "(large site configs can take 1–2 minutes).",
            timed_out=True,
        ) from exc
    except httpx.HTTPError as exc:
        raise GeminiError(f"Gemini request failed: {exc}") from exc

    if response.status_code >= 400:
        detail = response.text[:500]
        # Older Flash models may reject thinkingLevel — retry without it once.
        if (
            thinking_level
            and response.status_code == 400
            and "thinking" in detail.lower()
        ):
            logger.warning(
                "Gemini rejected thinkingConfig; retrying without thinkingLevel"
            )
            return _generate_once(
                settings=settings,
                prompt=prompt,
                image_base64=image_base64,
                image_mime_type=image_mime_type,
                images=images,
                token_budget=token_budget,
                thinking_level=None,
            )
        raise GeminiError(f"Gemini HTTP {response.status_code}: {detail}")

    try:
        body = response.json()
    except json.JSONDecodeError as exc:
        raise GeminiError(f"Gemini returned non-JSON envelope: {exc}") from exc

    text, finish_reason = _extract_text_and_finish(body)
    if not text:
        if finish_reason == "MAX_TOKENS":
            raise GeminiError(
                "Gemini hit the output token limit before finishing JSON "
                "(thinking used the whole budget). Retrying with a larger limit…",
                truncated=True,
            )
        raise GeminiError("Gemini returned an empty response")

    text = _strip_code_fences(text)

    if finish_reason == "MAX_TOKENS":
        # If JSON still parses, accept it; otherwise treat as truncated.
        try:
            parsed = json.loads(text)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass
        raise GeminiError(
            "Gemini hit the output token limit before finishing JSON "
            "(thinking models spend this budget on reasoning too). "
            "Retry Generate — the client will bump the limit automatically.",
            truncated=True,
        )

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError as exc:
        truncated = "Unterminated string" in str(exc) or "Expecting" in str(exc)
        raise GeminiError(
            f"Gemini returned invalid/truncated JSON: {exc}. Try Generate again.",
            truncated=truncated,
        ) from exc

    if not isinstance(parsed, dict):
        raise GeminiError("Gemini JSON root must be an object")
    return parsed


def _strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _extract_text_and_finish(body: dict[str, Any]) -> tuple[str, str | None]:
    candidates = body.get("candidates") or []
    if not candidates:
        return "", None
    candidate = candidates[0]
    finish_reason = candidate.get("finishReason")
    if isinstance(finish_reason, str):
        finish = finish_reason
    else:
        finish = None
    content = candidate.get("content") or {}
    parts = content.get("parts") or []
    chunks: list[str] = []
    for part in parts:
        text = part.get("text")
        if isinstance(text, str):
            chunks.append(text)
    return "".join(chunks).strip(), finish
