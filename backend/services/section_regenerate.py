"""Targeted regeneration of a single WebsiteConfig section (content + media)."""

from __future__ import annotations

import json
from copy import deepcopy
from typing import Any

from ai.assemble import _default_props, _merge_props
from ai.gemini_client import GeminiError, generate_website_config_json
from ai.normalize import attach_media_ids, normalize_ai_website_config
from component_catalog.catalog import VARIANTS_BY_TYPE
from schemas.website_config import WebsiteConfig
from services.settings import Settings
from services.validation import ValidationError, validate_media_ids, validate_website_config

# Content-only slots for Gemini. Owner layout prefs (photo fit, dim, spacing)
# are NOT AI fields — regenerate must keep them.
_SLOT_FIELDS: dict[str, list[str]] = {
    "navbar": [
        "brandName",
        "links",
        "ctaLabel",
        "ctaHref",
        "mobileMenuStyle",
        "brandSide",
        "linksAlign",
        "linkGap",
    ],
    "hero": [
        "headline",
        "subheadline",
        "eyebrow",
        "ctaLabel",
        "ctaHref",
        "ctaStyle",
        "secondaryCtaLabel",
        "secondaryCtaHref",
        "secondaryCtaStyle",
    ],
    "about": [
        "heading",
        "subheading",
        "titleText",
        "body",
        "paragraphs",
        "pullQuote",
        "principles",
        "textAlign",
    ],
    "services": ["heading", "subheading", "textAlign", "items"],
    "pricing": ["heading", "subheading", "textAlign", "items"],
    "gallery": ["heading", "subheading", "textAlign"],
    "testimonials": ["heading", "subheading", "textAlign", "items"],
    "cta": ["heading", "subheading", "body", "textAlign", "ctaLabel", "ctaHref"],
    "contact": [
        "heading",
        "subheading",
        "textAlign",
        "address",
        "phone",
        "email",
        "hours",
    ],
    "footer": [
        "brandName",
        "tagline",
        "copyright",
        "address",
        "phone",
        "email",
        "hours",
    ],
}

# Presentation props the owner sets in studio — never take these from AI.
_TYPOGRAPHY_LAYOUT_KEYS = (
    "textAlign",
    "titleAlign",
    "headingAlign",
    "subheadingAlign",
    "bodyAlign",
    "textOffsetX",
    "textOffsetY",
    "headingSize",
    "subheadingSize",
    "headingFont",
    "subheadingFont",
    "headingColor",
    "subheadingColor",
    "titleSize",
    "titleFont",
    "titleColor",
    "bodySize",
    "imageSize",
    "imageOffsetX",
    "imageOffsetY",
    "sectionHeight",
    "headlineSize",
    "headlineStyle",
    "subheadlineSize",
    "subheadlineStyle",
    "contentBlocks",
    "textHrefs",
    "imageHref",
    "mediaHrefs",
    "ctaSize",
    "secondaryCtaSize",
)

_LAYOUT_PROP_KEYS: dict[str, tuple[str, ...]] = {
    "hero": (
        *_TYPOGRAPHY_LAYOUT_KEYS,
        "sideInset",
        "verticalInset",
        "bottomFade",
        "imageFit",
        "imagePosition",
        "mediaVeil",
        "ctaStyle",
        "secondaryCtaStyle",
    ),
    "about": (*_TYPOGRAPHY_LAYOUT_KEYS, "imageFit", "imagePosition", "mediaVeil"),
    "services": (*_TYPOGRAPHY_LAYOUT_KEYS, "imageFit", "imagePosition"),
    "gallery": (*_TYPOGRAPHY_LAYOUT_KEYS, "imageFit", "imagePosition"),
    "pricing": _TYPOGRAPHY_LAYOUT_KEYS,
    "testimonials": _TYPOGRAPHY_LAYOUT_KEYS,
    "cta": _TYPOGRAPHY_LAYOUT_KEYS,
    "contact": _TYPOGRAPHY_LAYOUT_KEYS,
}


def build_section_content_prompt(
    *,
    business_name: str,
    business_type: str | None,
    description: str | None,
    services: list[str] | None,
    contact: dict[str, Any] | None,
    section: dict[str, Any],
    media: list[dict[str, Any]] | None,
    inspiration_hint: str | None = None,
) -> str:
    section_id = str(section.get("id") or "")
    section_type = str(section.get("type") or "")
    variant = str(section.get("variant") or "")
    fields = _SLOT_FIELDS.get(section_type, [])
    media_payload = media or []
    lines = [
        "Fill CONTENT for ONE website section only. Return ONLY JSON:",
        f'{{"content":{{"{section_id}":{{...}}}},"mediaAssignments":{{"{section_id}":["media-id"]}}}}',
        "Do not invent layout, HTML, CSS, JSX, type, or variant.",
        f"Section id={section_id} type={section_type} variant={variant} fields={json.dumps(fields)}",
        "Keep strings short. Plain local-business voice.",
        f'Business name: "{business_name}"',
    ]
    if business_type:
        lines.append(f"Business type: {business_type}")
    if description:
        lines.append(f"Business description: {description}")
    if inspiration_hint:
        lines.append(
            "Owner brief for THIS section (follow closely; write content that "
            f"matches this intent): {inspiration_hint}"
        )
    if services and section_type == "services":
        lines.append(
            "Services items MUST use these names: "
            + json.dumps(services, separators=(",", ":"))
        )
    if contact and section_type == "contact":
        lines.append(
            "Use these owner facts when present: "
            + json.dumps(contact, separators=(",", ":"))
        )
    if media_payload:
        lines.append(
            "Assign only these media ids (honor [story:*] tags when present): "
            + json.dumps(media_payload, separators=(",", ":"))
        )
    else:
        lines.append("No media — omit mediaAssignments or use {}.")
    return "\n".join(lines)


def regenerate_section(
    *,
    settings: Settings,
    config: WebsiteConfig | dict[str, Any],
    section_id: str,
    business_name: str,
    business_type: str | None = None,
    description: str | None = None,
    services: list[str] | None = None,
    contact: dict[str, Any] | None = None,
    media: list[dict[str, Any]] | None = None,
    inspiration_hint: str | None = None,
) -> WebsiteConfig:
    """
    Regenerate one section's props + mediaIds via Gemini content slots.
    Other sections are left untouched. Validated before return.
    """
    if not settings.gemini_configured:
        raise GeminiError("GEMINI_API_KEY is not configured")

    if isinstance(config, WebsiteConfig):
        data = config.model_dump(mode="python")
    else:
        data = deepcopy(config)

    sections = data.get("sections")
    if not isinstance(sections, list):
        raise ValidationError("Config has no sections.")

    prior_by_id = {
        str(s.get("id")): deepcopy(s)
        for s in sections
        if isinstance(s, dict) and s.get("id")
    }

    target: dict[str, Any] | None = None
    target_index = -1
    for index, section in enumerate(sections):
        if isinstance(section, dict) and str(section.get("id")) == section_id:
            target = section
            target_index = index
            break
    if target is None:
        raise ValidationError(f"Section '{section_id}' was not found.")

    section_type = str(target.get("type") or "")
    allowed_variants = VARIANTS_BY_TYPE.get(section_type) or []
    if not allowed_variants:
        raise ValidationError(f"Unknown section type '{section_type}'.")

    prompt = build_section_content_prompt(
        business_name=business_name,
        business_type=business_type,
        description=description,
        services=services,
        contact=contact,
        section=target,
        media=media,
        inspiration_hint=inspiration_hint,
    )
    raw = generate_website_config_json(
        settings=settings,
        prompt=prompt,
        max_output_tokens=4096,
        thinking_level="LOW",
    )
    content_map = raw.get("content") if isinstance(raw.get("content"), dict) else {}
    media_map = (
        raw.get("mediaAssignments")
        if isinstance(raw.get("mediaAssignments"), dict)
        else {}
    )
    slot = content_map.get(section_id)
    if not isinstance(slot, dict):
        slot = content_map.get(section_type) if isinstance(content_map.get(section_type), dict) else {}

    base_props = _default_props(
        section_type,
        business_name=business_name,
        business_type=business_type,
        services=services,
        contact=contact,
    )
    # Keep existing props as a floor so navbar links survive soft AI replies.
    existing_props = target.get("props") if isinstance(target.get("props"), dict) else {}
    # Strip layout keys from the AI slot — model often invents imageFit:cover
    # and undoes the owner's "show all" / dimming choices.
    content_slot = {
        key: value
        for key, value in (slot or {}).items()
        if key not in _LAYOUT_PROP_KEYS.get(section_type, ())
    }
    merged = _merge_props(_merge_props(base_props, existing_props), content_slot)
    for key in _LAYOUT_PROP_KEYS.get(section_type, ()):
        if key in existing_props and existing_props[key] is not None:
            merged[key] = deepcopy(existing_props[key])

    replacement = {
        "id": section_id,
        "type": section_type,
        "variant": target.get("variant"),
        "props": merged,
    }
    media_ids = media_map.get(section_id) or media_map.get(section_type)
    if isinstance(media_ids, list):
        cleaned = [str(mid) for mid in media_ids if mid]
        if cleaned:
            replacement["mediaIds"] = cleaned
    elif isinstance(media_ids, str) and media_ids.strip():
        replacement["mediaIds"] = [media_ids.strip()]
    else:
        # Keep the photo the owner already placed when AI omits media.
        prior_media = target.get("mediaIds")
        if isinstance(prior_media, list) and prior_media:
            replacement["mediaIds"] = [str(mid) for mid in prior_media if mid]

    sections[target_index] = replacement
    data["sections"] = sections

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

    theme = data.get("theme") if isinstance(data.get("theme"), dict) else {}
    normalized = normalize_ai_website_config(
        data,
        fallback_site_name=business_name,
        fallback_services=services,
        fallback_contact=contact,
        fallback_template_id=theme.get("templateId"),
        image_count=image_count,
        video_count=len(video_media_ids),
    )
    # Re-apply only this section's AI media when attach would skip filled sections.
    # Story-aware attach still redistributes when tags are present.
    normalized = attach_media_ids(
        normalized,
        media_id_list,
        video_media_ids=video_media_ids,
        media_items=media,
    )

    # Preserve non-target sections (normalize/attach must not wipe polished beats).
    # For the target, re-apply owner layout props after normalize scrubbing.
    for section in normalized.get("sections") or []:
        if not isinstance(section, dict):
            continue
        sid = str(section.get("id") or "")
        prior = prior_by_id.get(sid)
        if not prior:
            continue
        if sid == section_id:
            prior_props = prior.get("props") if isinstance(prior.get("props"), dict) else {}
            section_props = section.get("props") if isinstance(section.get("props"), dict) else {}
            for key in _LAYOUT_PROP_KEYS.get(section_type, ()):
                if key in prior_props and prior_props[key] is not None:
                    section_props[key] = deepcopy(prior_props[key])
            section["props"] = section_props
            if not section.get("mediaIds") and prior.get("mediaIds"):
                section["mediaIds"] = list(prior["mediaIds"])
            # Phone override is owner-only — never drop it on rewrite.
            if prior.get("mobileMediaIds"):
                section["mobileMediaIds"] = list(prior["mobileMediaIds"])
            # Phone-only layout overrides are owner-only too.
            if prior.get("mobileProps"):
                section["mobileProps"] = deepcopy(prior["mobileProps"])
            if prior.get("variant"):
                section["variant"] = prior["variant"]
            continue
        # Non-target: keep polished copy/media; attach may have cleared empties.
        if not section.get("mediaIds") and prior.get("mediaIds"):
            section["mediaIds"] = list(prior["mediaIds"])
        if prior.get("mobileMediaIds"):
            section["mobileMediaIds"] = list(prior["mobileMediaIds"])
        if prior.get("mobileProps"):
            section["mobileProps"] = deepcopy(prior["mobileProps"])
        if isinstance(prior.get("props"), dict):
            section["props"] = deepcopy(prior["props"])
        if prior.get("variant"):
            section["variant"] = prior["variant"]

    validated = validate_website_config(WebsiteConfig.model_validate(normalized))
    allowed = {mid for mid in media_id_list if mid}
    if allowed:
        validated = validate_media_ids(validated, allowed)
    return validated
