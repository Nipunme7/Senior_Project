"""Deterministic WebsiteConfig assembly from template recipe + AI content slots."""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from component_catalog.site_templates import (
    CURRENT_TEMPLATE_VERSION,
    get_template,
    recipe_variant_for_type,
    resolve_template_id,
    template_section_order,
)


def looks_like_content_payload(raw: dict[str, Any]) -> bool:
    """True when Gemini returned content slots instead of a full WebsiteConfig."""
    if not isinstance(raw, dict):
        return False
    if isinstance(raw.get("sections"), list):
        return False
    content = raw.get("content")
    return isinstance(content, dict) and bool(content)


def assemble_website_config_from_content(
    raw: dict[str, Any],
    *,
    business_name: str,
    business_type: str | None = None,
    style: str | None = None,
    template_id: str | None = None,
    services: list[str] | None = None,
    contact: dict[str, Any] | None = None,
    selected_sections: list[str] | None = None,
    image_count: int = 0,
    video_count: int = 0,
    primary_color: str | None = None,
    secondary_color: str | None = None,
    accent_color: str | None = None,
) -> dict[str, Any]:
    """
    Merge Gemini content/mediaAssignments into a locked recipe skeleton.
    Layout (order + variants) comes only from the template registry.
    """
    resolved_template_id = resolve_template_id(template_id, style)
    template = get_template(resolved_template_id, style)
    section_types = template_section_order(template, selected_sections)

    content_map = raw.get("content") if isinstance(raw.get("content"), dict) else {}
    media_map = (
        raw.get("mediaAssignments")
        if isinstance(raw.get("mediaAssignments"), dict)
        else {}
    )

    resolved_style = (style or template.get("style") or "modern").strip()
    theme = {
        "style": resolved_style,
        "primaryColor": primary_color or "#111111",
        "secondaryColor": secondary_color or "#F4F1EA",
        "accentColor": accent_color or "#C9A45C",
        "templateId": resolved_template_id,
        "templateVersion": int(template.get("version") or CURRENT_TEMPLATE_VERSION),
    }

    sections: list[dict[str, Any]] = []
    type_counts: dict[str, int] = {}
    for section_type in section_types:
        type_counts[section_type] = type_counts.get(section_type, 0) + 1
        # Stable per-type ids (hero_01, services_01) so navbar scroll anchors match.
        section_id = f"{section_type}_{type_counts[section_type]:02d}"
        variant = recipe_variant_for_type(
            template,
            section_type,
            image_count=image_count,
            video_count=video_count,
        ) or "centered"

        slot = content_map.get(section_id)
        if not isinstance(slot, dict):
            # Allow type-keyed content as a soft fallback.
            slot = content_map.get(section_type)
        if not isinstance(slot, dict):
            slot = {}

        props = _default_props(
            section_type,
            business_name=business_name,
            business_type=business_type,
            services=services,
            contact=contact,
        )
        props = _merge_props(props, slot)

        section: dict[str, Any] = {
            "id": section_id,
            "type": section_type,
            "variant": variant,
            "props": props,
        }

        media_ids = media_map.get(section_id) or media_map.get(section_type)
        if isinstance(media_ids, list):
            cleaned = [str(mid) for mid in media_ids if mid]
            if cleaned:
                section["mediaIds"] = cleaned
        elif isinstance(media_ids, str) and media_ids.strip():
            section["mediaIds"] = [media_ids.strip()]

        sections.append(section)

    return {
        "siteName": business_name,
        "theme": theme,
        "sections": sections,
    }


def assemble_draft_skeleton(
    *,
    business_name: str,
    business_type: str | None = None,
    style: str | None = None,
    template_id: str | None = None,
    services: list[str] | None = None,
    contact: dict[str, Any] | None = None,
    selected_sections: list[str] | None = None,
    image_count: int = 0,
    video_count: int = 0,
    primary_color: str | None = None,
    secondary_color: str | None = None,
    accent_color: str | None = None,
    navbar_variant: str | None = None,
    navbar_links: list[dict[str, str]] | None = None,
    navbar_cta_label: str | None = None,
    navbar_cta_href: str | None = None,
) -> dict[str, Any]:
    """
    Build a locked recipe skeleton with placeholder copy (no Gemini).
    Applies owner navbar scroll/external link decisions when provided.
    """
    assembled = assemble_website_config_from_content(
        {"content": {}},
        business_name=business_name,
        business_type=business_type,
        style=style,
        template_id=template_id,
        services=services,
        contact=contact,
        selected_sections=selected_sections,
        image_count=image_count,
        video_count=video_count,
        primary_color=primary_color,
        secondary_color=secondary_color,
        accent_color=accent_color,
    )

    for section in assembled.get("sections") or []:
        if not isinstance(section, dict) or section.get("type") != "navbar":
            continue
        if navbar_variant:
            section["variant"] = str(navbar_variant)
        props = section.get("props") if isinstance(section.get("props"), dict) else {}
        if navbar_links is not None:
            cleaned_links: list[dict[str, str]] = []
            for link in navbar_links:
                if not isinstance(link, dict):
                    continue
                label = str(link.get("label") or "").strip()
                href = str(link.get("href") or "").strip()
                if label and href:
                    cleaned_links.append({"label": label, "href": href})
            if cleaned_links:
                props["links"] = cleaned_links
        if navbar_cta_label is not None:
            props["ctaLabel"] = str(navbar_cta_label).strip() or None
        if navbar_cta_href is not None:
            props["ctaHref"] = str(navbar_cta_href).strip() or None
        props["brandName"] = business_name
        section["props"] = props
        break

    return assembled


def _default_props(
    section_type: str,
    *,
    business_name: str,
    business_type: str | None,
    services: list[str] | None,
    contact: dict[str, Any] | None,
) -> dict[str, Any]:
    brief = contact or {}
    if section_type == "navbar":
        # Minimal starter — text Home link only; solid CTA added later (e.g. Visit).
        return {
            "brandName": business_name,
            "ctaLabel": None,
            "ctaHref": None,
            "links": [
                {"label": "Home", "href": "#hero_01"},
            ],
        }
    if section_type == "hero":
        return {
            "headline": business_name,
            "subheadline": (business_type or "Local service you can trust.").strip(),
            "ctaLabel": "Learn more",
            "ctaHref": "#hero_01",
        }
    if section_type == "about":
        return {
            "heading": "About",
            "body": f"About {business_name}.",
        }
    if section_type == "services":
        items = [{"name": name} for name in (services or []) if str(name).strip()]
        if not items:
            items = [{"name": "Consultation"}]
        return {"heading": "Services", "items": items}
    if section_type == "pricing":
        return {
            "heading": "Pricing",
            "items": [{"name": "Standard", "price": "Contact us"}],
        }
    if section_type == "gallery":
        return {"heading": "Photos"}
    if section_type == "testimonials":
        return {
            "heading": "Reviews",
            "items": [
                {
                    "quote": f"Always leave {business_name} looking good.",
                    "name": "Sam",
                }
            ],
        }
    if section_type == "cta":
        return {
            "heading": f"Visit {business_name}",
            "ctaLabel": "Call us",
            "ctaHref": "#contact_01",
        }
    if section_type == "contact":
        props: dict[str, Any] = {"heading": "Contact"}
        for key in ("phone", "email", "address", "hours"):
            value = brief.get(key)
            if value:
                props[key] = value
        social = {
            key: brief[key]
            for key in (
                "instagram",
                "facebook",
                "twitter",
                "linkedin",
                "tiktok",
                "youtube",
            )
            if brief.get(key)
        }
        if social:
            props["social"] = social
        return props
    if section_type == "footer":
        props: dict[str, Any] = {
            "brandName": business_name,
            "copyright": f"© {business_name}",
        }
        for key in ("phone", "email", "address", "hours"):
            value = brief.get(key)
            if value:
                props[key] = value
        social = {
            key: brief[key]
            for key in (
                "instagram",
                "facebook",
                "twitter",
                "linkedin",
                "tiktok",
                "youtube",
            )
            if brief.get(key)
        }
        if social:
            props["social"] = social
        return props
    return {}


def _merge_props(base: dict[str, Any], slot: dict[str, Any]) -> dict[str, Any]:
    merged = deepcopy(base)
    for key, value in slot.items():
        if key in ("type", "variant", "id"):
            continue
        if value is None:
            continue
        if isinstance(value, str) and not value.strip():
            continue
        merged[key] = value
    return merged
