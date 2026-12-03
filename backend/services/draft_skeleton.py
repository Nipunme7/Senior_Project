"""Assemble a validated recipe skeleton for the guided section builder."""

from __future__ import annotations

from typing import Any

from ai.assemble import assemble_draft_skeleton
from ai.normalize import _repair_navbar_scroll_targets, normalize_ai_website_config
from schemas.website_config import WebsiteConfig
from services.validation import validate_website_config


def build_draft_skeleton(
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
) -> WebsiteConfig:
    raw = assemble_draft_skeleton(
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
        navbar_variant=navbar_variant,
        navbar_links=navbar_links,
        navbar_cta_label=navbar_cta_label,
        navbar_cta_href=navbar_cta_href,
    )
    # Apply owner colors before normalize so theme survives defaults.
    theme = raw.get("theme") if isinstance(raw.get("theme"), dict) else {}
    if primary_color:
        theme["primaryColor"] = primary_color
    if secondary_color:
        theme["secondaryColor"] = secondary_color
    if accent_color:
        theme["accentColor"] = accent_color
    raw["theme"] = theme

    normalized = normalize_ai_website_config(
        raw,
        fallback_site_name=business_name,
        fallback_services=services,
        fallback_contact=contact,
        fallback_template_id=template_id,
        image_count=image_count,
        video_count=video_count,
    )
    # Re-apply navbar decisions after normalize (normalize may rebuild props).
    for section in normalized.get("sections") or []:
        if not isinstance(section, dict) or section.get("type") != "navbar":
            continue
        if navbar_variant:
            section["variant"] = navbar_variant
        props = section.get("props") if isinstance(section.get("props"), dict) else {}
        if navbar_links is not None:
            cleaned = [
                {"label": str(link["label"]), "href": str(link["href"])}
                for link in navbar_links
                if isinstance(link, dict)
                and str(link.get("label") or "").strip()
                and str(link.get("href") or "").strip()
            ]
            if cleaned:
                props["links"] = cleaned
        if navbar_cta_label is not None:
            props["ctaLabel"] = navbar_cta_label or None
        if navbar_cta_href is not None:
            props["ctaHref"] = navbar_cta_href or None
        props["brandName"] = business_name
        section["props"] = props
        break

    # Owner (or AI) hrefs must resolve to sections that exist on this page.
    sections = normalized.get("sections")
    if isinstance(sections, list):
        _repair_navbar_scroll_targets(sections)

    return validate_website_config(WebsiteConfig.model_validate(normalized))
