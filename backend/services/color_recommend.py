"""Recommend WebsiteConfig theme colors via Gemini (optionally multimodal from photos)."""

from __future__ import annotations

import base64
import re
from typing import Any

from ai.color_prompt import build_color_recommend_prompt
from ai.gemini_client import GeminiError, generate_website_config_json
from ai.normalize import _hex_luminance
from services.settings import Settings
from services.validation import ValidationError

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|jpg|png|webp));base64,(.+)$",
    re.IGNORECASE | re.DOTALL,
)
_HEX_RE = re.compile(r"^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$")

_MAX_IMAGES = 4
_MAX_IMAGE_BYTES = 900_000


def _normalize_hex(value: Any, fallback: str) -> str:
    raw = str(value or "").strip()
    if not _HEX_RE.match(raw):
        return fallback
    cleaned = raw.lstrip("#")
    if len(cleaned) == 3:
        cleaned = "".join(ch * 2 for ch in cleaned)
    return f"#{cleaned.lower()}"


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
        raise ValidationError("Color photo was not valid base64.") from exc
    if not raw:
        raise ValidationError("Color photo was empty.")
    if len(raw) > _MAX_IMAGE_BYTES:
        raise ValidationError(
            "A color photo is too large (max ~900KB each). Try again with smaller images."
        )
    return mime, base64.b64encode(raw).decode("ascii")


def _ensure_contrast(primary: str, secondary: str, accent: str) -> tuple[str, str, str]:
    """Guarantee readable ink vs background; nudge accent if it collapses into bg."""
    bg_l = _hex_luminance(primary)
    ink_l = _hex_luminance(secondary)
    if abs(bg_l - ink_l) < 0.28:
        secondary = "#f4efe7" if bg_l < 0.45 else "#171615"
    accent_l = _hex_luminance(accent)
    if abs(bg_l - accent_l) < 0.12:
        accent = "#c4a579" if bg_l < 0.45 else "#0f766e"
    return primary, secondary, accent


def recommend_theme_colors(
    *,
    settings: Settings,
    business_name: str,
    business_type: str | None = None,
    description: str | None = None,
    style: str | None = None,
    template_id: str | None = None,
    style_hint: str | None = None,
    image_data_urls: list[str] | None = None,
) -> dict[str, Any]:
    """
    Ask Gemini for primary/secondary/accent colors.
    Site style/template leads; photos refine accents when provided.
    Never returns unvalidated hex values.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    urls = [item for item in (image_data_urls or []) if str(item).strip()]
    if len(urls) > _MAX_IMAGES:
        urls = urls[:_MAX_IMAGES]

    images: list[dict[str, str]] = []
    for data_url in urls:
        mime, b64 = _parse_image(data_url)
        images.append({"mime_type": mime, "data": b64})

    prompt = build_color_recommend_prompt(
        business_name=business_name,
        business_type=business_type,
        description=description,
        style=style,
        template_id=template_id,
        style_hint=style_hint,
        image_count=len(images),
    )

    # Thinking models count reasoning toward maxOutputTokens. Color JSON is tiny,
    # but a 512 cap often exhausts on thoughts and returns finishReason=MAX_TOKENS.
    raw = generate_website_config_json(
        settings=settings,
        prompt=prompt,
        images=images or None,
        max_output_tokens=8192,
        thinking_level="LOW",
    )

    primary = _normalize_hex(raw.get("primaryColor"), "#111111")
    secondary = _normalize_hex(raw.get("secondaryColor"), "#F4EFE7")
    accent = _normalize_hex(raw.get("accentColor"), "#C4A579")
    primary, secondary, accent = _ensure_contrast(primary, secondary, accent)

    label = str(raw.get("label") or "AI palette").strip()[:64] or "AI palette"
    rationale = str(raw.get("rationale") or "").strip()[:400]

    return {
        "primaryColor": primary,
        "secondaryColor": secondary,
        "accentColor": accent,
        "label": label,
        "rationale": rationale,
        "imageCount": len(images),
    }
