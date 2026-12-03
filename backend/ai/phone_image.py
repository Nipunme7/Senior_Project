"""Gemini portrait recrop for phone-only site photos."""

from __future__ import annotations

import base64
import re
from typing import Any

import httpx

from ai.gemini_client import GeminiError, GEMINI_API_BASE
from services.settings import Settings

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|jpg|png|webp));base64,(.+)$",
    re.IGNORECASE | re.DOTALL,
)

_PHONE_TIMEOUT = httpx.Timeout(connect=30.0, read=180.0, write=60.0, pool=30.0)

_PHONE_PROMPT = (
    "Recrop this photo as a vertical 9:16 portrait composition for a phone screen. "
    "Keep the same subject, place, and people — do not invent a different scene. "
    "Fill the portrait frame; no letterboxing, no added text or logos. "
    "Return only the image."
)


def _parse_data_url(image_data_url: str) -> tuple[str, str]:
    cleaned = image_data_url.strip()
    match = _DATA_URL_RE.match(cleaned)
    if not match:
        raise GeminiError("Phone photo must be a data:image/...;base64 URL.")
    mime = match.group(1).lower().replace("image/jpg", "image/jpeg")
    b64 = match.group(2).replace("\n", "").replace(" ", "")
    try:
        raw = base64.b64decode(b64, validate=False)
    except Exception as exc:  # noqa: BLE001
        raise GeminiError("Phone photo was not valid base64.") from exc
    if not raw:
        raise GeminiError("Phone photo was empty.")
    if len(raw) > 1_200_000:
        raise GeminiError("Phone photo is too large (max ~1.2MB). Compress and retry.")
    return mime, base64.b64encode(raw).decode("ascii")


def generate_phone_photo(
    *,
    settings: Settings,
    image_data_url: str,
) -> dict[str, Any]:
    """Ask the image model for a 9:16 recrop. Image-only — no business copy."""
    if not settings.gemini_api_key:
        raise GeminiError("GEMINI_API_KEY is not configured")

    mime, b64 = _parse_data_url(image_data_url)
    model = settings.gemini_image_model
    url = f"{GEMINI_API_BASE}/models/{model}:generateContent?key={settings.gemini_api_key}"

    payload = {
        "contents": [
            {
                "role": "user",
                "parts": [
                    {"text": _PHONE_PROMPT},
                    {"inline_data": {"mime_type": mime, "data": b64}},
                ],
            }
        ],
        "generationConfig": {
            "responseModalities": ["TEXT", "IMAGE"],
        },
    }

    try:
        response = httpx.post(url, json=payload, timeout=_PHONE_TIMEOUT)
    except httpx.TimeoutException as exc:
        raise GeminiError(
            "Phone photo timed out. Try a smaller photo or retry.",
            timed_out=True,
        ) from exc
    except httpx.HTTPError as exc:
        raise GeminiError(f"Phone photo request failed: {exc}") from exc

    if response.status_code >= 400:
        raise GeminiError(
            f"Phone photo HTTP {response.status_code}: {response.text[:500]}"
        )

    body = response.json()
    candidates = body.get("candidates") or []
    if not candidates:
        raise GeminiError("Phone photo returned no candidates.")

    parts = (candidates[0].get("content") or {}).get("parts") or []
    for part in parts:
        inline = part.get("inlineData") or part.get("inline_data")
        if not isinstance(inline, dict):
            continue
        out_mime = str(inline.get("mimeType") or inline.get("mime_type") or "image/png")
        out_data = str(inline.get("data") or "").strip()
        if out_data:
            return {
                "mimeType": out_mime,
                "imageDataUrl": f"data:{out_mime};base64,{out_data}",
            }

    raise GeminiError(
        "Phone photo did not return an image. "
        "Check GEMINI_IMAGE_MODEL (e.g. gemini-2.5-flash-image) and billing."
    )
