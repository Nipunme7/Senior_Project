"""Recommend imagePosition for phone object-cover crops via Gemini (multimodal)."""

from __future__ import annotations

import base64
import re
from typing import Any

from ai.focal_prompt import build_focal_recommend_prompt
from ai.gemini_client import GeminiError, generate_website_config_json
from services.settings import Settings
from services.validation import ValidationError

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|jpg|png|webp));base64,(.+)$",
    re.IGNORECASE | re.DOTALL,
)

_ALLOWED_POSITIONS = frozenset({"top", "center", "bottom"})
_MAX_IMAGE_BYTES = 900_000


def _parse_image(image_data_url: str) -> tuple[str, str]:
    cleaned = image_data_url.strip()
    match = _DATA_URL_RE.match(cleaned)
    if match:
        mime = match.group(1).lower().replace("image/jpg", "image/jpeg")
        b64 = match.group(2).replace("\n", "").replace(" ", "")
    else:
        mime = "image/jpeg"
        b64 = cleaned.replace("\n", "").replace(" ", "")
    try:
        raw = base64.b64decode(b64, validate=False)
    except Exception as exc:  # noqa: BLE001
        raise ValidationError("Focus photo was not valid base64.") from exc
    if not raw:
        raise ValidationError("Focus photo was empty.")
    if len(raw) > _MAX_IMAGE_BYTES:
        raise ValidationError(
            "Focus photo is too large (max ~900KB). Compress and retry."
        )
    return mime, base64.b64encode(raw).decode("ascii")


def _normalize_position(value: Any) -> str:
    raw = str(value or "").strip().lower()
    if raw in _ALLOWED_POSITIONS:
        return raw
    return "center"


def recommend_phone_focus(
    *,
    settings: Settings,
    image_data_url: str,
    business_name: str,
    business_type: str | None = None,
    section_type: str | None = None,
    role_hint: str | None = None,
) -> dict[str, Any]:
    """
    Ask Gemini which object-position keeps the subject visible on a tall phone crop.
    Returns structured imagePosition only — never a new image.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    mime, b64 = _parse_image(image_data_url)
    prompt = build_focal_recommend_prompt(
        business_name=business_name,
        business_type=business_type,
        section_type=section_type,
        role_hint=role_hint,
    )

    raw = generate_website_config_json(
        settings=settings,
        prompt=prompt,
        images=[{"mime_type": mime, "data": b64}],
        max_output_tokens=4096,
        thinking_level="LOW",
    )

    position = _normalize_position(raw.get("imagePosition"))
    rationale = str(raw.get("rationale") or "").strip()[:280]

    return {
        "imagePosition": position,
        "rationale": rationale,
    }
