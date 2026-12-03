"""Full-site WebsiteConfig generation via Gemini + validation gate."""

from __future__ import annotations

from typing import Any

from pydantic import ValidationError as PydanticValidationError

from ai.assemble import assemble_website_config_from_content, looks_like_content_payload
from ai.gemini_client import GeminiError, generate_website_config_json
from ai.normalize import attach_media_ids, normalize_ai_website_config
from ai.prompts import build_content_generation_prompt, build_generation_prompt
from schemas.website_config import WebsiteConfig
from services.settings import Settings
from services.validation import ValidationError, validate_media_ids, validate_website_config

MAX_VALIDATION_RETRIES = 2


def generate_validated_website_config(
    *,
    settings: Settings,
    business_name: str,
    business_type: str | None = None,
    description: str | None = None,
    services: list[str] | None = None,
    contact: dict[str, Any] | None = None,
    style: str | None = None,
    template_id: str | None = None,
    media: list[dict[str, Any]] | None = None,
    sections: list[str] | None = None,
    inspiration_hint: str | None = None,
) -> WebsiteConfig:
    """
    Ask Gemini for content slots (preferred) or a full WebsiteConfig (fallback),
    assemble/normalize, validate, and retry on schema failure.
    Timeouts are not retried. Never returns unvalidated AI output.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    allowed_media_ids = {
        str(item["id"])
        for item in (media or [])
        if isinstance(item, dict) and item.get("id")
    }

    media_id_list = [
        str(item["id"])
        for item in (media or [])
        if isinstance(item, dict) and item.get("id")
    ]
    video_media_ids = [
        str(item["id"])
        for item in (media or [])
        if isinstance(item, dict)
        and item.get("id")
        and str(item.get("kind") or item.get("type") or "image").lower() == "video"
    ]
    image_count = sum(
        1
        for item in (media or [])
        if isinstance(item, dict)
        and str(item.get("kind") or item.get("type") or "image").lower() != "video"
    )
    video_count = len(video_media_ids)

    # Prefer Essential when the owner has no photos/videos.
    effective_template_id = template_id
    if image_count == 0 and video_count == 0 and not template_id:
        effective_template_id = "essential"

    repair_notes: str | None = None
    last_error: str | None = None

    for attempt in range(MAX_VALIDATION_RETRIES):
        # Attempt 0: content-slot contract (Gemini fills copy only).
        # Later attempts: full WebsiteConfig prompt as compatibility fallback.
        if attempt == 0:
            prompt = build_content_generation_prompt(
                business_name=business_name,
                business_type=business_type,
                description=description,
                services=services,
                contact=contact,
                style=style,
                template_id=effective_template_id,
                media=media,
                sections=sections,
                inspiration_hint=inspiration_hint,
                repair_notes=repair_notes,
            )
        else:
            prompt = build_generation_prompt(
                business_name=business_name,
                business_type=business_type,
                description=description,
                services=services,
                contact=contact,
                style=style,
                template_id=effective_template_id,
                media=media,
                sections=sections,
                inspiration_hint=inspiration_hint,
                repair_notes=repair_notes,
            )
        try:
            raw = generate_website_config_json(settings=settings, prompt=prompt)
            if looks_like_content_payload(raw):
                assembled = assemble_website_config_from_content(
                    raw,
                    business_name=business_name,
                    business_type=business_type,
                    style=style,
                    template_id=effective_template_id,
                    services=services,
                    contact=contact,
                    selected_sections=sections,
                    image_count=image_count,
                    video_count=video_count,
                )
            else:
                assembled = raw

            normalized = normalize_ai_website_config(
                assembled,
                fallback_site_name=business_name,
                fallback_services=services,
                fallback_contact=contact,
                fallback_template_id=effective_template_id,
                image_count=image_count,
                video_count=video_count,
            )
            normalized = attach_media_ids(
                normalized,
                media_id_list,
                video_media_ids=video_media_ids,
                media_items=media,
            )
            config = WebsiteConfig.model_validate(normalized)
            config = validate_website_config(config)
            config = validate_media_ids(config, allowed_media_ids or None)
            return config
        except GeminiError as exc:
            if getattr(exc, "timed_out", False):
                raise
            last_error = str(exc)
            if getattr(exc, "truncated", False):
                repair_notes = (
                    "Previous JSON was truncated. Return fewer fields and much shorter strings."
                )
            else:
                repair_notes = last_error
        except (ValidationError, PydanticValidationError, ValueError) as exc:
            last_error = str(exc)
            repair_notes = last_error

    raise ValidationError(
        f"AI generation failed validation after {MAX_VALIDATION_RETRIES} attempts: {last_error}"
    )
