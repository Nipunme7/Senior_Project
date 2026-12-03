"""Visual QA: Gemini reviews a site snapshot and returns compact config patches."""

from __future__ import annotations

import base64
import copy
import re
from typing import Any

from pydantic import ValidationError as PydanticValidationError

from ai.gemini_client import GeminiError, generate_website_config_json
from ai.normalize import normalize_ai_website_config
from ai.visual_qa_prompt import build_visual_qa_prompt
from schemas.website_config import WebsiteConfig
from services.settings import Settings
from services.validation import ValidationError, validate_media_ids, validate_website_config

_DATA_URL_RE = re.compile(
    r"^data:(image/(?:jpeg|jpg|png|webp));base64,(.+)$",
    re.IGNORECASE | re.DOTALL,
)

# Keep payloads manageable for Gemini free/flash tiers.
_MAX_IMAGE_BYTES = 1_500_000


def _parse_image(image_data_url: str) -> tuple[str, str]:
    cleaned = image_data_url.strip()
    match = _DATA_URL_RE.match(cleaned)
    if match:
        mime = match.group(1).lower().replace("image/jpg", "image/jpeg")
        b64 = match.group(2).replace("\n", "").replace(" ", "")
    else:
        # Raw base64 fallback — assume jpeg.
        mime = "image/jpeg"
        b64 = cleaned.replace("\n", "").replace(" ", "")
    try:
        raw = base64.b64decode(b64, validate=False)
    except Exception as exc:  # noqa: BLE001
        raise ValidationError("Screenshot image was not valid base64.") from exc
    if not raw:
        raise ValidationError("Screenshot image was empty.")
    if len(raw) > _MAX_IMAGE_BYTES:
        raise ValidationError(
            "Screenshot is too large for visual QA (max ~1.5MB). Try again."
        )
    return mime, base64.b64encode(raw).decode("ascii")


def _is_full_website_config(payload: dict[str, Any]) -> bool:
    return (
        isinstance(payload.get("siteName"), str)
        and isinstance(payload.get("theme"), dict)
        and isinstance(payload.get("sections"), list)
    )


def _apply_section_patches(
    config_dict: dict[str, Any],
    patches: list[Any],
) -> dict[str, Any]:
    updated = copy.deepcopy(config_dict)
    sections = updated.get("sections")
    if not isinstance(sections, list):
        return updated

    by_id = {
        section.get("id"): section
        for section in sections
        if isinstance(section, dict) and isinstance(section.get("id"), str)
    }

    for patch in patches:
        if not isinstance(patch, dict):
            continue
        section_id = patch.get("id")
        if not isinstance(section_id, str) or section_id not in by_id:
            continue
        target = by_id[section_id]

        variant = patch.get("variant")
        if isinstance(variant, str) and variant.strip():
            target["variant"] = variant.strip()

        props_patch = patch.get("props")
        if isinstance(props_patch, dict) and props_patch:
            existing = target.get("props")
            if isinstance(existing, dict):
                merged = {**existing, **props_patch}
            else:
                merged = dict(props_patch)
            target["props"] = merged

        if "mediaIds" in patch:
            media_ids = patch.get("mediaIds")
            if media_ids is None:
                target["mediaIds"] = None
            elif isinstance(media_ids, list):
                target["mediaIds"] = [str(item) for item in media_ids if item]

    return updated


def run_visual_qa(
    *,
    settings: Settings,
    config: WebsiteConfig,
    image_data_url: str,
    allowed_media_ids: set[str] | None = None,
) -> WebsiteConfig:
    """
    Send rendered snapshot + config to Gemini; apply compact patches; validate.
    Never returns unvalidated AI output.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    mime, image_b64 = _parse_image(image_data_url)
    config_dict = config.model_dump(mode="json")
    template_id = config.theme.templateId
    prompt = build_visual_qa_prompt(config=config_dict, template_id=template_id)

    raw = generate_website_config_json(
        settings=settings,
        prompt=prompt,
        image_base64=image_b64,
        image_mime_type=mime,
        # Compact patches only — keep output small to avoid MAX_TOKENS truncation.
        max_output_tokens=8192,
        thinking_level="LOW",

    )

    # Count images already attached on the config for template fallbacks.
    image_count = 0
    for section in config.sections:
        image_count += len(section.mediaIds or [])

    try:
        if _is_full_website_config(raw):
            # Backward-compatible path if the model still returns a full config.
            normalized = normalize_ai_website_config(
                raw,
                fallback_site_name=config.siteName,
                fallback_template_id=template_id,
                image_count=image_count,
            )
        else:
            patches = raw.get("sectionPatches")
            if patches is None:
                patches = []
            if not isinstance(patches, list):
                raise ValidationError("Visual QA sectionPatches must be a list.")
            if len(patches) > 20:
                raise ValidationError("Visual QA returned too many section patches.")
            normalized = _apply_section_patches(config_dict, patches)

        theme = normalized.get("theme") if isinstance(normalized.get("theme"), dict) else {}
        theme["primaryColor"] = config.theme.primaryColor
        theme["secondaryColor"] = config.theme.secondaryColor
        theme["accentColor"] = config.theme.accentColor
        theme["style"] = config.theme.style
        theme["templateId"] = template_id or theme.get("templateId")
        theme["templateVersion"] = config.theme.templateVersion
        theme["visualQaPassed"] = True
        normalized["theme"] = theme
        normalized["siteName"] = config.siteName

        fixed = WebsiteConfig.model_validate(normalized)
        fixed = validate_website_config(fixed)
        fixed = validate_media_ids(fixed, allowed_media_ids)
        fixed.theme.visualQaPassed = True
        return fixed
    except (ValidationError, PydanticValidationError, ValueError) as exc:
        raise ValidationError(f"Visual QA produced invalid config: {exc}") from exc
