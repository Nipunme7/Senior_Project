"""Prompt construction for full-site WebsiteConfig generation."""

from __future__ import annotations

import json
from typing import Any

from component_catalog.catalog import SECTION_TYPES, get_component_catalog
from component_catalog.site_templates import (
    CURRENT_TEMPLATE_VERSION,
    get_template,
    recipe_variant_for_type,
    resolve_template_id,
    template_section_order,
)

DEFAULT_SECTION_ORDER = ("hero", "about", "services", "contact", "footer")


def resolve_requested_sections(
    sections: list[str] | None,
    *,
    template_id: str | None = None,
    style: str | None = None,
) -> list[str]:
    """Order sections from the site template recipe intersected with owner selection."""
    allowed = set(SECTION_TYPES)
    template = get_template(template_id, style)
    ordered = [
        section_type
        for section_type in template_section_order(template, sections)
        if section_type in allowed
    ]
    if ordered:
        return ordered

    # Extreme fallback if template somehow empty.
    fallback: list[str] = []
    seen: set[str] = set()
    for raw in sections or list(DEFAULT_SECTION_ORDER):
        value = str(raw).strip().lower()
        if value not in allowed or value in seen:
            continue
        fallback.append(value)
        seen.add(value)
    if "hero" not in seen:
        fallback.insert(0, "hero")
    if "footer" not in seen:
        fallback.append("footer")
    return fallback


def build_generation_prompt(
    *,
    business_name: str,
    business_type: str | None,
    description: str | None,
    services: list[str] | None,
    contact: dict[str, Any] | None,
    style: str | None,
    media: list[dict[str, Any]] | None,
    sections: list[str] | None = None,
    template_id: str | None = None,
    inspiration_hint: str | None = None,
    repair_notes: str | None = None,
) -> str:
    catalog = get_component_catalog()
    media_payload = media or []
    resolved_template_id = resolve_template_id(template_id, style)
    template = get_template(resolved_template_id, style)
    section_order = resolve_requested_sections(
        sections,
        template_id=resolved_template_id,
        style=style,
    )
    section_count = len(section_order)

    image_count = sum(
        1
        for item in media_payload
        if isinstance(item, dict)
        and str(item.get("kind") or item.get("type") or "image").lower() != "video"
    )
    video_count = sum(
        1
        for item in media_payload
        if isinstance(item, dict)
        and str(item.get("kind") or item.get("type") or "image").lower() == "video"
    )

    locked_variants = []
    for section_type in section_order:
        variant = recipe_variant_for_type(
            template,
            section_type,
            image_count=image_count,
            video_count=video_count,
        )
        if variant:
            locked_variants.append({"type": section_type, "variant": variant})

    category = template.get("category") or template.get("label")
    lines = [
        "Generate a one-page small-business WebsiteConfig as JSON only.",
        "No React/HTML/CSS. Fill props and mediaIds only — do not invent layout.",
        (
            f'Use site template "{resolved_template_id}" ({template.get("label")}'
            + (f" — {category}" if category else "")
            + "). theme.templateId MUST equal that id."
        ),
        (
            "Write copy that fits this business category: "
            f"{category}. Keep tone cohesive across every section."
        ),
        (
            f"Exactly {section_count} sections, in this order: "
            + ", ".join(section_order)
            + ". Do not add other section types."
        ),
        "Use these EXACT type/variant pairs (do not change variants): "
        + json.dumps(locked_variants, separators=(",", ":")),
        "Keep all copy short (1 sentence max per field). Do not write long paragraphs.",
        (
            "Root keys: siteName, theme{style,primaryColor,secondaryColor,accentColor,templateId}, "
            "sections[{id,type,variant,props,mediaIds?}]."
        ),
    ]
    if video_count > 0:
        lines.append(
            "At least one video media id is available — put a video id in the hero "
            "mediaIds so the video-background hero can play."
        )
    lines.extend(
        [
            "",
            "Naming and voice (follow strictly):",
            (
                f'siteName MUST be exactly "{business_name}" — '
                "never invent a new brand, slogan-name, or AI rebrand."
            ),
            (
                "Write like a real local owner typed this in a hurry: plain, specific, human. "
                "Not a marketing agency. Not a startup landing page."
            ),
            (
                "Ban these words/phrases: elevate, unlock, seamless, embark, journey, passion, "
                "delve, tapestry, nestled, curated experience, transformative, reimagine, "
                "beckons, oasis, one-stop, where excellence meets, game-changer, leverage, "
                "synergy, indulge, bespoke lifestyle, welcome to the future."
            ),
            (
                "Hero headline: use the business name, or a short concrete offer "
                '(e.g. "Ceramic coating", "Fresh bread daily") — not a poetic slogan.'
            ),
            (
                "CTAs: Book now, Call us, Visit today, Get a quote — "
                'not "Begin your journey" or "Discover more".'
            ),
            (
                "Testimonials: first names only, one specific detail, ordinary wording. "
                'No "highly recommend this establishment".'
            ),
            "About/services: say what they actually do. Skip filler adjectives.",
            (
                "Theme colors: primaryColor = page background, secondaryColor = main text/ink, "
                "accentColor = highlights/CTAs. Prefer the owner-provided palette when given."
            ),
            "",
            f"Business name: {business_name}",
        ]
    )

    if business_type:
        lines.append(f"Business type: {business_type}")
    if description:
        lines.append(f"Description: {description}")
    if style:
        lines.append(f"Style: {style}")
    lines.append(f"Template: {resolved_template_id}")
    if inspiration_hint:
        lines.append(f"Visual inspiration: {inspiration_hint}")
    if services:
        lines.append(
            "Services list (REQUIRED for services section props.items — "
            "each item {name, description}; use these names): "
            + json.dumps(services, separators=(",", ":"))
        )
    if contact:
        contact_bits = {k: v for k, v in contact.items() if v}
        if contact_bits:
            lines.append(f"Contact: {json.dumps(contact_bits, separators=(',', ':'))}")
            social_keys = (
                "instagram",
                "facebook",
                "twitter",
                "linkedin",
                "tiktok",
                "youtube",
            )
            if any(contact_bits.get(key) for key in social_keys):
                lines.append(
                    "Put provided social URLs into contact.props.social "
                    "as {instagram?,facebook?,twitter?,linkedin?,tiktok?,youtube?}."
                )

    # Slim catalog for prompts — variants already locked by template.
    slim_catalog = {
        "designStyles": catalog.get("designStyles"),
        "sectionTypes": catalog.get("sectionTypes"),
        "templateId": resolved_template_id,
        "lockedVariants": locked_variants,
    }
    lines.append("Catalog: " + json.dumps(slim_catalog, separators=(",", ":")))

    if media_payload:
        lines.append(
            "Media (REQUIRED: put these ids into section mediaIds — never invent ids). "
            "If a description contains [story:front|offer|about|extra], assign that id to "
            "hero / services / about / contact accordingly. "
            "Otherwise: hero gets video first then 1 image; services gets several images; "
            "about and contact get images; gallery gets leftovers: "
            + json.dumps(media_payload, separators=(",", ":"))
        )
    else:
        lines.append("No media uploaded. Omit mediaIds.")

    if repair_notes:
        lines.append("Fix previous validation errors: " + repair_notes)

    return "\n".join(lines)


def build_content_generation_prompt(
    *,
    business_name: str,
    business_type: str | None,
    description: str | None,
    services: list[str] | None,
    contact: dict[str, Any] | None,
    style: str | None,
    media: list[dict[str, Any]] | None,
    sections: list[str] | None = None,
    template_id: str | None = None,
    inspiration_hint: str | None = None,
    repair_notes: str | None = None,
) -> str:
    """
    Ask Gemini for content slots + media assignments only.
    Layout/variants are assembled server-side from the template recipe.
    """
    media_payload = media or []
    resolved_template_id = resolve_template_id(template_id, style)
    template = get_template(resolved_template_id, style)
    section_order = resolve_requested_sections(
        sections,
        template_id=resolved_template_id,
        style=style,
    )

    image_count = sum(
        1
        for item in media_payload
        if isinstance(item, dict)
        and str(item.get("kind") or item.get("type") or "image").lower() != "video"
    )
    video_count = sum(
        1
        for item in media_payload
        if isinstance(item, dict)
        and str(item.get("kind") or item.get("type") or "image").lower() == "video"
    )

    slots: list[dict[str, Any]] = []
    type_counts: dict[str, int] = {}
    for section_type in section_order:
        type_counts[section_type] = type_counts.get(section_type, 0) + 1
        section_id = f"{section_type}_{type_counts[section_type]:02d}"
        variant = recipe_variant_for_type(
            template,
            section_type,
            image_count=image_count,
            video_count=video_count,
        )
        fields = _slot_fields_for_type(section_type)
        slots.append(
            {
                "id": section_id,
                "type": section_type,
                "variant": variant,
                "fields": fields,
            }
        )

    category = template.get("category") or template.get("label")
    lines = [
        "Fill website CONTENT only as JSON. Do not invent layout, React, HTML, or CSS.",
        (
            f'Template "{resolved_template_id}" v{template.get("version", CURRENT_TEMPLATE_VERSION)} '
            f"({template.get('label')} — {category}) is already locked on the server."
        ),
        "Return ONLY this shape:",
        '{"content":{"<sectionId>":{...props}},"mediaAssignments":{"<sectionId>":["media-id"]}}',
        "Do NOT return siteName, theme, sections, type, or variant keys.",
        "Use these exact section ids and only the listed fields:",
        json.dumps(slots, separators=(",", ":")),
        "Keep every string short (1 sentence max). Plain local-business voice — not agency marketing.",
        (
            "Ban: elevate, unlock, seamless, embark, journey, passion, curated, transformative, "
            "bespoke, world-class, premium experience, discover more, begin your."
        ),
        f'Business name (use in hero when natural): "{business_name}"',
    ]
    if business_type:
        lines.append(f"Business type: {business_type}")
    if description:
        lines.append(f"Description: {description}")
    if inspiration_hint:
        lines.append(f"Tone hint: {inspiration_hint}")
    if services:
        lines.append(
            "Services items MUST use these names (add short descriptions): "
            + json.dumps(services, separators=(",", ":"))
        )
    if contact:
        contact_bits = {k: v for k, v in contact.items() if v}
        if contact_bits:
            lines.append(
                "Contact facts (prefer these exact values in contact slot): "
                + json.dumps(contact_bits, separators=(",", ":"))
            )
    if media_payload:
        lines.append(
            "Assign only these media ids via mediaAssignments (never invent ids). "
            "Honor [story:front|offer|about|extra] tags → hero / services / about / contact. "
            "Put multiple offer photos on services; about and contact should also get photos: "
            + json.dumps(media_payload, separators=(",", ":"))
        )
    else:
        lines.append("No media uploaded — omit mediaAssignments or use {}.")
    if repair_notes:
        lines.append("Fix previous errors: " + repair_notes)
    return "\n".join(lines)


def _slot_fields_for_type(section_type: str) -> list[str]:
    if section_type == "navbar":
        return ["brandName", "ctaLabel", "ctaHref"]
    if section_type == "hero":
        return ["headline", "subheadline", "eyebrow", "ctaLabel", "ctaHref"]
    if section_type == "about":
        return ["heading", "body", "pullQuote"]
    if section_type == "services":
        return ["heading", "items"]
    if section_type == "pricing":
        return ["heading", "items"]
    if section_type == "gallery":
        return ["heading"]
    if section_type == "testimonials":
        return ["heading", "items"]
    if section_type == "cta":
        return ["heading", "body", "ctaLabel", "ctaHref"]
    if section_type == "contact":
        return ["heading", "phone", "email", "address", "hours", "social"]
    if section_type == "footer":
        return ["brandName", "tagline", "copyright"]
    return []
