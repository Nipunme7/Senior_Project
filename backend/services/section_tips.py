"""Gemini tips for the open studio section (advice only — no site mutations)."""

from __future__ import annotations

import base64
import re
from typing import Any

from ai.gemini_client import GeminiError, generate_website_config_json
from ai.section_tips_prompt import build_section_tips_prompt
from services.settings import Settings
from services.validation import ValidationError

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|jpg|png|webp));base64,(.+)$",
    re.IGNORECASE | re.DOTALL,
)

_MAX_IMAGE_BYTES = 900_000
_MAX_TIPS = 4
_MAX_TIP_CHARS = 180


def _try_attach_image(image_data_url: str | None) -> dict[str, str] | None:
    if not image_data_url or not image_data_url.strip():
        return None
    try:
        mime, data = _parse_image(image_data_url)
    except ValidationError:
        return None
    return {"mime_type": mime, "data": data}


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
        raise ValidationError("Tip photo was not valid base64.") from exc
    if not raw:
        raise ValidationError("Tip photo was empty.")
    if len(raw) > _MAX_IMAGE_BYTES:
        raise ValidationError(
            "Tip photo is too large (max ~900KB). Compress and retry."
        )
    return mime, base64.b64encode(raw).decode("ascii")


def _clean_tip(value: Any) -> str | None:
    text = str(value or "").strip()
    text = re.sub(r"<[^>]+>", "", text)
    text = " ".join(text.split())
    if len(text) < 8:
        return None
    return text[:_MAX_TIP_CHARS]


def _normalize_tips(raw: Any) -> list[str]:
    if not isinstance(raw, list):
        return []
    tips: list[str] = []
    seen: set[str] = set()
    for item in raw:
        cleaned = _clean_tip(item)
        if not cleaned:
            continue
        key = cleaned.lower()
        if key in seen:
            continue
        seen.add(key)
        tips.append(cleaned)
        if len(tips) >= _MAX_TIPS:
            break
    return tips


def recommend_section_tips(
    *,
    settings: Settings,
    section_type: str,
    section_title: str | None = None,
    business_name: str | None = None,
    business_type: str | None = None,
    template_id: str | None = None,
    variant: str | None = None,
    preview_device: str | None = None,
    photo_count: int = 0,
    video_count: int = 0,
    allowed_variants: list[str] | None = None,
    present_section_types: list[str] | None = None,
    editor_state: dict[str, Any] | None = None,
    reference_image_data_url: str | None = None,
    section_image_data_url: str | None = None,
) -> dict[str, Any]:
    """
    Short tips for the open section. May use the inspiration screenshot and/or
    a snapshot of the current section. Never returns WebsiteConfig.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    images: list[dict[str, str]] = []
    has_reference = False
    has_section_snapshot = False
    ref = _try_attach_image(reference_image_data_url)
    if ref:
        images.append(ref)
        has_reference = True
    snap = _try_attach_image(section_image_data_url)
    if snap:
        images.append(snap)
        has_section_snapshot = True

    prompt = build_section_tips_prompt(
        section_type=section_type.strip() or "hero",
        section_title=section_title,
        business_name=business_name,
        business_type=business_type,
        template_id=template_id,
        variant=variant,
        preview_device=preview_device,
        photo_count=photo_count,
        video_count=video_count,
        allowed_variants=allowed_variants,
        present_section_types=present_section_types,
        editor_state=editor_state,
        has_reference=has_reference,
        has_section_snapshot=has_section_snapshot,
    )

    raw = generate_website_config_json(
        settings=settings,
        prompt=prompt,
        images=images or None,
        max_output_tokens=2048,
        thinking_level="MEDIUM",
    )
    tips = _normalize_tips(raw.get("tips"))
    return {"tips": tips}
