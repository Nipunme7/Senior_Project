"""Recommend a template recipe from an inspiration screenshot (multimodal Gemini)."""

from __future__ import annotations

import base64
import re
from typing import Any

from ai.gemini_client import GeminiError, generate_website_config_json
from ai.normalize import _hex_luminance
from ai.reference_prompt import build_reference_recommend_prompt
from component_catalog.catalog import DESIGN_STYLES
from component_catalog.site_templates import SITE_TEMPLATES, resolve_template_id
from services.settings import Settings
from services.validation import ValidationError

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|jpg|png|webp));base64,(.+)$",
    re.IGNORECASE | re.DOTALL,
)
_HEX_RE = re.compile(r"^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$")
# Client compresses screenshots first; keep a headroom for high-DPI JPEGs.
_MAX_IMAGE_BYTES = 2_500_000

_ALLOWED_SCROLL_TARGETS = {
    "hero",
    "services",
    "about",
    "gallery",
    "pricing",
    "testimonials",
    "cta",
    "contact",
}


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
        raise ValidationError("Reference image was not valid base64.") from exc
    if not raw:
        raise ValidationError("Reference image was empty.")
    if len(raw) > _MAX_IMAGE_BYTES:
        raise ValidationError(
            "Reference image is still too large after upload. "
            "Try a simpler screenshot or a smaller crop."
        )
    return mime, base64.b64encode(raw).decode("ascii")


def _ensure_contrast(primary: str, secondary: str, accent: str) -> tuple[str, str, str]:
    bg_l = _hex_luminance(primary)
    ink_l = _hex_luminance(secondary)
    if abs(bg_l - ink_l) < 0.28:
        secondary = "#f4efe7" if bg_l < 0.45 else "#171615"
    accent_l = _hex_luminance(accent)
    if abs(bg_l - accent_l) < 0.12:
        accent = "#c4a579" if bg_l < 0.45 else "#0f766e"
    return primary, secondary, accent


def _template_catalog() -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for template in SITE_TEMPLATES.values():
        rows.append(
            {
                "id": template["id"],
                "label": template.get("label"),
                "category": template.get("category"),
                "style": template.get("style"),
                "sections": [
                    s.get("type")
                    for s in (template.get("sections") or [])
                    if isinstance(s, dict)
                ],
            }
        )
    return rows


def _validate_nav_hints(raw: Any) -> list[dict[str, str]]:
    if not isinstance(raw, list):
        return [
            {"label": "Offer", "mode": "scroll", "target": "services"},
            {"label": "Story", "mode": "scroll", "target": "about"},
            {"label": "Visit", "mode": "scroll", "target": "contact"},
        ]
    hints: list[dict[str, str]] = []
    for item in raw[:6]:
        if not isinstance(item, dict):
            continue
        label = str(item.get("label") or "").strip()
        mode = str(item.get("mode") or "scroll").strip().lower()
        target = str(item.get("target") or "").strip()
        if not label or not target:
            continue
        if mode == "external":
            if not target.startswith(("http://", "https://", "mailto:", "tel:")):
                continue
            hints.append({"label": label, "mode": "external", "target": target})
        else:
            section_type = target.lstrip("#").split("_")[0].lower()
            if section_type not in _ALLOWED_SCROLL_TARGETS:
                continue
            hints.append({"label": label, "mode": "scroll", "target": section_type})
    return hints or [
        {"label": "Offer", "mode": "scroll", "target": "services"},
        {"label": "Story", "mode": "scroll", "target": "about"},
        {"label": "Visit", "mode": "scroll", "target": "contact"},
    ]


def recommend_from_reference(
    *,
    settings: Settings,
    image_data_url: str,
    business_name: str | None = None,
    business_type: str | None = None,
    category_hint: str | None = None,
) -> dict[str, Any]:
    """
    Ask Gemini which approved recipe matches an inspiration screenshot.
    Returns validated templateId / style / colors / navHints — never markup.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    mime, b64 = _parse_image(image_data_url)
    prompt = build_reference_recommend_prompt(
        business_name=business_name,
        business_type=business_type,
        category_hint=category_hint,
        available_templates=_template_catalog(),
    )
    raw = generate_website_config_json(
        settings=settings,
        prompt=prompt,
        images=[{"mime_type": mime, "data": b64}],
        max_output_tokens=4096,
        thinking_level="LOW",
    )
    if not isinstance(raw, dict):
        raise ValidationError("Reference recommendation was not an object.")

    style = str(raw.get("style") or "modern").strip().lower()
    if style not in DESIGN_STYLES:
        style = "modern"
    template_id = resolve_template_id(raw.get("templateId"), style)

    primary = _normalize_hex(raw.get("primaryColor"), "#111111")
    secondary = _normalize_hex(raw.get("secondaryColor"), "#f4efe7")
    accent = _normalize_hex(raw.get("accentColor"), "#c4a579")
    primary, secondary, accent = _ensure_contrast(primary, secondary, accent)

    template = SITE_TEMPLATES.get(template_id) or {}
    recipe_types = [
        str(s.get("type"))
        for s in (template.get("sections") or [])
        if isinstance(s, dict) and s.get("type")
    ]
    suggested = raw.get("suggestedSections")
    if isinstance(suggested, list) and suggested:
        allowed = set(recipe_types)
        suggested_sections = [
            str(t) for t in suggested if str(t) in allowed
        ] or recipe_types
    else:
        suggested_sections = recipe_types

    rationale = str(raw.get("rationale") or "").strip()[:280]

    return {
        "templateId": template_id,
        "style": style,
        "primaryColor": primary,
        "secondaryColor": secondary,
        "accentColor": accent,
        "suggestedSections": suggested_sections,
        "navHints": _validate_nav_hints(raw.get("navHints")),
        "rationale": rationale,
    }


def recommend_from_curated_style(
    *,
    style: str,
    template_id: str | None = None,
) -> dict[str, Any]:
    """Deterministic recommendation when the owner picks a curated look (no Gemini)."""
    resolved_style = style if style in DESIGN_STYLES else "modern"
    resolved_id = resolve_template_id(template_id, resolved_style)
    template = SITE_TEMPLATES.get(resolved_id) or {}
    suggested_sections = [
        str(s.get("type"))
        for s in (template.get("sections") or [])
        if isinstance(s, dict) and s.get("type")
    ]
    # Sensible defaults by style mood.
    if resolved_style == "luxury":
        colors = ("#0c0c0c", "#f4efe7", "#c4a579")
    elif resolved_style == "minimal":
        colors = ("#faf8f4", "#171615", "#957257")
    elif resolved_style == "professional":
        colors = ("#0f172a", "#f8fafc", "#94a3b8")
    else:
        colors = ("#0f766e", "#f0fdfa", "#99f6e4")

    return {
        "templateId": resolved_id,
        "style": resolved_style,
        "primaryColor": colors[0],
        "secondaryColor": colors[1],
        "accentColor": colors[2],
        "suggestedSections": suggested_sections,
        "navHints": [
            {"label": "Offer", "mode": "scroll", "target": "services"},
            {"label": "Story", "mode": "scroll", "target": "about"},
            {"label": "Visit", "mode": "scroll", "target": "contact"},
        ],
        "rationale": f"Matched curated {resolved_style} look to recipe {resolved_id}.",
    }
