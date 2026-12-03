"""Best-effort cleanup of Gemini WebsiteConfig JSON before Pydantic validation."""

from __future__ import annotations

import re
from copy import deepcopy
from typing import Any

from component_catalog.catalog import DESIGN_STYLES, VARIANTS_BY_TYPE
from schemas.website_config import sanitize_mobile_props
from component_catalog.site_templates import (
    CURRENT_TEMPLATE_VERSION,
    get_template,
    recipe_variant_for_type,
    resolve_template_id,
)

# Retired / broken layout IDs → a polished implemented variant.
_VARIANT_ALIASES: dict[str, str] = {
    "photo-frame": "luxury-centered",
    "bento-showcase": "luxury-centered",
    "dashboard-preview": "luxury-centered",
}

def _hex_luminance(hex_color: str) -> float:
    raw = hex_color.strip().lstrip("#")
    if len(raw) == 3:
        raw = "".join(ch * 2 for ch in raw)
    if len(raw) != 6:
        return 0.0
    try:
        r = int(raw[0:2], 16) / 255
        g = int(raw[2:4], 16) / 255
        b = int(raw[4:6], 16) / 255
    except ValueError:
        return 0.0
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


# Marketing / LLM filler that makes small-business sites sound fake.
_AI_CLICHE_RE = re.compile(
    r"\b("
    r"elevate|elevated|unlock|seamless|embark|journey|passion|delve|tapestry|"
    r"nestled|curated|transformative|reimagine|beckons|oasis|one[\s-]?stop|"
    r"excellence meets|game[\s-]?changer|leverage|synergy|indulge|bespoke|"
    r"welcome to the future|discover more|begin your|unparalleled|exquisite|"
    r"cutting[\s-]?edge|next[\s-]?level|holistic|empower"
    r"|premium|top[-\s]?notch|world[-\s]?class|highly recommended|best[-\s]?in"
    r")\b",
    re.IGNORECASE,
)


def normalize_ai_website_config(
    raw: dict[str, Any],
    *,
    fallback_site_name: str | None = None,
    fallback_services: list[str] | None = None,
    fallback_contact: dict[str, Any] | None = None,
    fallback_template_id: str | None = None,
    image_count: int | None = None,
    video_count: int | None = None,
) -> dict[str, Any]:
    data = deepcopy(raw)

    # Unwrap accidental nesting.
    if "config" in data and isinstance(data["config"], dict):
        data = data["config"]
    if "websiteConfig" in data and isinstance(data["websiteConfig"], dict):
        data = data["websiteConfig"]

    # When the owner business name is provided, always keep it (ignore AI rebrands).
    owner_name = (fallback_site_name or "").strip()
    ai_name = str(data.get("siteName") or "").strip()
    site_name = owner_name or ai_name or "My Business"
    theme_in = data.get("theme") if isinstance(data.get("theme"), dict) else {}
    style = str(theme_in.get("style") or "modern").strip()
    if style not in DESIGN_STYLES:
        style = "modern"

    primary_color = str(theme_in.get("primaryColor") or "#111111")
    secondary_color = str(theme_in.get("secondaryColor") or "").strip()
    if not secondary_color:
        # Dark bases get light ink; light bases get dark ink.
        secondary_color = (
            "#F4F1EA" if _hex_luminance(primary_color) < 0.45 else "#171615"
        )

    template_id = resolve_template_id(
        fallback_template_id or theme_in.get("templateId"),
        style,
    )
    template = get_template(template_id, style)

    # Count images from section mediaIds when caller did not pass a count.
    sections_preview = data.get("sections") if isinstance(data.get("sections"), list) else []
    inferred_images = 0
    for section in sections_preview:
        if not isinstance(section, dict):
            continue
        media_ids = section.get("mediaIds")
        if isinstance(media_ids, list):
            inferred_images += len([mid for mid in media_ids if mid])
    resolved_image_count = image_count if image_count is not None else inferred_images
    resolved_video_count = video_count if video_count is not None else 0

    version_in = theme_in.get("templateVersion")
    try:
        template_version = (
            int(version_in) if version_in is not None else CURRENT_TEMPLATE_VERSION
        )
    except (TypeError, ValueError):
        template_version = CURRENT_TEMPLATE_VERSION
    if template_version < 1:
        template_version = CURRENT_TEMPLATE_VERSION

    theme = {
        "style": style,
        "primaryColor": primary_color,
        "secondaryColor": secondary_color,
        "accentColor": str(theme_in.get("accentColor") or "#C9A45C"),
        "templateId": template_id,
        "templateVersion": template_version,
    }

    sections_in = data.get("sections")
    if not isinstance(sections_in, list):
        sections_in = []

    sections: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    for index, section in enumerate(sections_in):
        if not isinstance(section, dict):
            continue
        section_type = str(section.get("type") or "").strip()
        if section_type not in VARIANTS_BY_TYPE:
            continue

        allowed = VARIANTS_BY_TYPE[section_type]
        # Template recipe wins over AI-chosen variants.
        forced = recipe_variant_for_type(
            template,
            section_type,
            image_count=resolved_image_count,
            video_count=resolved_video_count,
        )
        variant = str(forced or section.get("variant") or "").strip()
        variant = _VARIANT_ALIASES.get(variant, variant)
        if variant not in allowed:
            variant = allowed[0]

        section_id = str(section.get("id") or f"{section_type}_{index + 1:02d}").strip()
        if not section_id or section_id in seen_ids:
            section_id = f"{section_type}_{index + 1:02d}"
        # Still colliding — force unique.
        base_id = section_id
        suffix = 2
        while section_id in seen_ids:
            section_id = f"{base_id}_{suffix}"
            suffix += 1
        seen_ids.add(section_id)

        props_in = section.get("props") if isinstance(section.get("props"), dict) else {}
        props = _normalize_props(
            section_type,
            props_in,
            site_name,
            fallback_services=fallback_services,
            fallback_contact=fallback_contact,
        )

        normalized: dict[str, Any] = {
            "id": section_id,
            "type": section_type,
            "variant": variant,
            "props": props,
        }
        media_ids = section.get("mediaIds")
        if isinstance(media_ids, list):
            cleaned = [str(mid) for mid in media_ids if mid]
            if cleaned:
                normalized["mediaIds"] = cleaned
        mobile_media_ids = section.get("mobileMediaIds")
        if isinstance(mobile_media_ids, list):
            mobile_cleaned = [str(mid) for mid in mobile_media_ids if mid]
            if mobile_cleaned:
                normalized["mobileMediaIds"] = mobile_cleaned
        # Owner phone-only layout overrides: keep only allowed scalar keys.
        mobile_props = sanitize_mobile_props(section.get("mobileProps"))
        if mobile_props:
            normalized["mobileProps"] = mobile_props

        sections.append(normalized)

    if not sections:
        sections = [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {
                    "headline": site_name,
                    "subheadline": "Come see us.",
                },
            }
        ]

    _repair_navbar_scroll_targets(sections)

    return {
        "siteName": site_name,
        "theme": theme,
        "sections": sections,
    }


def _guess_nav_section(label: str, href: str, present: set[str]) -> str | None:
    href = (href or "").strip()
    if href.startswith("#"):
        candidate = href[1:].split("_")[0].lower()
        if candidate in present and candidate not in ("navbar", "footer"):
            return candidate
    low = (label or "").lower()
    mapping = [
        (("wine", "offer", "menu", "service", "shop", "product", "taste"), "services"),
        (("story", "about", "team", "history"), "about"),
        (("visit", "contact", "hours", "location", "book", "reserve"), "contact"),
        (("gallery", "photo", "look"), "gallery"),
        (("price", "pricing", "rate"), "pricing"),
        (("home", "main", "explore", "welcome"), "hero"),
    ]
    for needles, section_type in mapping:
        if any(needle in low for needle in needles) and section_type in present:
            return section_type
    if "hero" in present:
        return "hero"
    for fallback in ("contact", "about", "services"):
        if fallback in present:
            return fallback
    return None


def _repair_navbar_scroll_targets(sections: list[dict[str, Any]]) -> None:
    """Force navbar/hero CTAs to in-page anchors that exist — never leave dead links."""
    present = {
        str(section.get("type"))
        for section in sections
        if isinstance(section, dict) and section.get("type")
    }
    for section in sections:
        if not isinstance(section, dict):
            continue
        props = section.get("props")
        if not isinstance(props, dict):
            continue
        if section.get("type") == "navbar":
            raw_links = props.get("links")
            fixed: list[dict[str, str]] = []
            seen: set[str] = set()
            if isinstance(raw_links, list):
                for item in raw_links:
                    if not isinstance(item, dict):
                        continue
                    label = str(item.get("label") or "").strip()
                    href = str(item.get("href") or "").strip()
                    if not label:
                        continue
                    target = _guess_nav_section(label, href, present)
                    if not target or target in seen:
                        continue
                    seen.add(target)
                    fixed.append({"label": label, "href": f"#{target}_01"})
            # Always expose content sections that exist on this page.
            for section_type, label in (
                ("services", "Offer"),
                ("about", "Story"),
                ("gallery", "Gallery"),
                ("pricing", "Pricing"),
                ("testimonials", "Reviews"),
                ("cta", "Next"),
                ("contact", "Visit"),
                ("hero", "Home"),
            ):
                if section_type in present and section_type not in seen:
                    # Prefer Home only when nothing else made the bar.
                    if section_type == "hero" and fixed:
                        continue
                    fixed.append({"label": label, "href": f"#{section_type}_01"})
                    seen.add(section_type)
            props["links"] = fixed or None
            cta_href = str(props.get("ctaHref") or "")
            cta_target = _guess_nav_section(
                str(props.get("ctaLabel") or "Visit"),
                cta_href,
                present,
            )
            props["ctaHref"] = f"#{cta_target}_01" if cta_target else "#hero_01"
        elif section.get("type") == "hero":
            cta_href = str(props.get("ctaHref") or "")
            cta_target = _guess_nav_section(
                str(props.get("ctaLabel") or "Contact"),
                cta_href,
                present,
            )
            if cta_target:
                props["ctaHref"] = f"#{cta_target}_01"
            elif "contact" in present:
                props["ctaHref"] = "#contact_01"
            elif "hero" in present:
                props["ctaHref"] = "#hero_01"


def _normalize_props(
    section_type: str,
    props: dict[str, Any],
    site_name: str,
    *,
    fallback_services: list[str] | None = None,
    fallback_contact: dict[str, Any] | None = None,
) -> dict[str, Any]:
    if section_type == "navbar":
        links_in = props.get("links")
        links: list[dict[str, str]] = []
        if isinstance(links_in, list):
            for item in links_in:
                if not isinstance(item, dict):
                    continue
                label = str(item.get("label") or "").strip()
                href = str(item.get("href") or "").strip()
                if label and href:
                    links.append({"label": label, "href": href})
        # Defaults are repaired against real sections in _repair_navbar_scroll_targets.
        if not links:
            links = [
                {"label": "Home", "href": "#hero_01"},
            ]
        mobile_menu = _optional_str(props.get("mobileMenuStyle"))
        if mobile_menu not in ("solid", "frosted", "clear"):
            mobile_menu = None
        brand_side = _optional_str(props.get("brandSide"))
        if brand_side not in ("left", "right"):
            brand_side = None
        links_align = _optional_str(props.get("linksAlign"))
        if links_align not in ("left", "center", "right"):
            links_align = None
        link_gap = _optional_str(props.get("linkGap"))
        if link_gap not in ("sm", "md", "lg", "xl"):
            link_gap = None
        return {
            "brandName": _human_text(props.get("brandName"), fallback=site_name) or site_name,
            "links": links or None,
            "ctaLabel": _human_text(props.get("ctaLabel")),
            "ctaHref": _optional_str(props.get("ctaHref")) or "#hero_01",
            "mobileMenuStyle": mobile_menu,
            "brandSide": brand_side,
            "linksAlign": links_align,
            "linkGap": link_gap,
        }

    if section_type == "hero":
        headline = _human_text(props.get("headline"), fallback=site_name) or site_name
        # Invented brand slogans as headlines → use the real business name.
        if _looks_ai_copy(headline) or _looks_invented_brand(headline, site_name):
            headline = site_name
        cta = _human_text(props.get("ctaLabel"), fallback="Book now")
        if cta and _looks_ai_copy(cta):
            cta = "Book now"
        cta_style = _optional_str(props.get("ctaStyle"))
        if cta_style not in ("solid", "ghost"):
            cta_style = None
        secondary_style = _optional_str(props.get("secondaryCtaStyle"))
        if secondary_style not in ("solid", "ghost"):
            secondary_style = None
        secondary_label = props.get("secondaryCtaLabel")
        text_align = _optional_str(props.get("textAlign"))
        if text_align not in ("left", "center", "right"):
            text_align = None
        headline_size = _optional_str(props.get("headlineSize"))
        if headline_size not in ("sm", "md", "lg", "xl"):
            headline_size = None
        headline_style = _optional_str(props.get("headlineStyle"))
        if headline_style not in ("sans", "serif", "italic"):
            headline_style = None
        sub_size = _optional_str(props.get("subheadlineSize"))
        if sub_size not in ("sm", "md", "lg"):
            sub_size = None
        sub_style = _optional_str(props.get("subheadlineStyle"))
        if sub_style not in ("sans", "serif", "italic"):
            sub_style = None
        side_inset = _optional_str(props.get("sideInset"))
        if side_inset not in ("none", "sm", "md", "lg", "xl"):
            side_inset = None
        vertical_inset = _optional_str(props.get("verticalInset"))
        if vertical_inset not in ("none", "sm", "md", "lg", "xl"):
            vertical_inset = None
        bottom_fade = _optional_str(props.get("bottomFade"))
        if bottom_fade not in ("none", "soft"):
            bottom_fade = None
        image_fit = _optional_str(props.get("imageFit"))
        if image_fit not in ("cover", "contain"):
            image_fit = None
        image_position = _optional_str(props.get("imagePosition"))
        if image_position not in ("center", "top", "bottom"):
            image_position = None
        media_veil = _optional_str(props.get("mediaVeil"))
        if media_veil not in ("none", "light", "medium", "heavy"):
            media_veil = None
        return {
            "headline": headline,
            "subheadline": _human_text(props.get("subheadline")),
            "eyebrow": _human_text(props.get("eyebrow")),
            "ctaLabel": cta,
            "ctaHref": _optional_str(props.get("ctaHref")),
            "ctaStyle": cta_style,
            "secondaryCtaLabel": (
                None
                if secondary_label is None
                else (_human_text(secondary_label) or "")
            ),
            "secondaryCtaHref": _optional_str(props.get("secondaryCtaHref")),
            "secondaryCtaStyle": secondary_style,
            "textAlign": text_align,
            "headlineSize": headline_size,
            "headlineStyle": headline_style,
            "subheadlineSize": sub_size,
            "subheadlineStyle": sub_style,
            "sideInset": side_inset,
            "verticalInset": vertical_inset,
            "bottomFade": bottom_fade,
            "imageFit": image_fit,
            "imagePosition": image_position,
            "mediaVeil": media_veil,
        }

    if section_type == "about":
        body = _human_text(props.get("body"), fallback=f"About {site_name}.")
        if not body or _looks_ai_copy(body):
            body = f"About {site_name}."
        principles_in = props.get("principles")
        principles: list[str] | None = None
        if isinstance(principles_in, list):
            cleaned = [str(item).strip() for item in principles_in if str(item).strip()]
            principles = cleaned or None
        image_fit = _optional_str(props.get("imageFit"))
        if image_fit not in ("cover", "contain"):
            image_fit = None
        image_position = _optional_str(props.get("imagePosition"))
        if image_position not in ("center", "top", "bottom"):
            image_position = None
        media_veil = _optional_str(props.get("mediaVeil"))
        if media_veil not in ("none", "light", "medium", "heavy"):
            media_veil = None
        return {
            "heading": _human_text(props.get("heading"), fallback="About"),
            "body": body,
            "pullQuote": _human_text(props.get("pullQuote")),
            "principles": principles,
            "imageFit": image_fit,
            "imagePosition": image_position,
            "mediaVeil": media_veil,
        }

    if section_type == "services":
        normalized_items = _normalize_service_items(props.get("items"))
        if not normalized_items:
            normalized_items = _services_from_brief(fallback_services)
        if not normalized_items:
            normalized_items = [
                {"name": "Consultation", "description": f"Talk with {site_name}."}
            ]
        for item in normalized_items:
            desc = item.get("description")
            if isinstance(desc, str) and _looks_ai_copy(desc):
                item["description"] = None
        image_fit = _optional_str(props.get("imageFit"))
        if image_fit not in ("cover", "contain"):
            image_fit = None
        image_position = _optional_str(props.get("imagePosition"))
        if image_position not in ("center", "top", "bottom"):
            image_position = None
        return {
            "heading": _human_text(props.get("heading"), fallback="Services") or "Services",
            "items": normalized_items,
            "imageFit": image_fit,
            "imagePosition": image_position,
        }

    if section_type == "pricing":
        items = _list_of_dicts(props.get("items"))
        normalized_items = []
        for item in items:
            name = str(item.get("name") or "").strip()
            price = str(item.get("price") or "").strip()
            if not name or not price:
                continue
            features = item.get("features")
            feature_list = (
                [str(f) for f in features if str(f).strip()]
                if isinstance(features, list)
                else None
            )
            normalized_items.append(
                {
                    "name": name,
                    "price": price,
                    "description": _optional_str(item.get("description")),
                    "features": feature_list or None,
                }
            )
        if not normalized_items:
            normalized_items = [{"name": "Standard", "price": "Contact us"}]
        return {
            "heading": _human_text(props.get("heading"), fallback="Pricing"),
            "items": normalized_items,
        }

    if section_type == "gallery":
        image_fit = _optional_str(props.get("imageFit"))
        if image_fit not in ("cover", "contain"):
            image_fit = None
        image_position = _optional_str(props.get("imagePosition"))
        if image_position not in ("center", "top", "bottom"):
            image_position = None
        return {
            "heading": _human_text(props.get("heading"), fallback="Photos"),
            "imageFit": image_fit,
            "imagePosition": image_position,
        }

    if section_type == "testimonials":
        items = _list_of_dicts(props.get("items"))
        normalized_items = []
        for item in items:
            quote = _human_text(item.get("quote"))
            name = str(item.get("name") or "").strip()
            if not quote or not name or _looks_ai_copy(quote):
                continue
            # Drop agency-style roles like "Satisfied Client".
            role = _optional_str(item.get("role"))
            if role and _looks_ai_copy(role):
                role = None
            normalized_items.append(
                {
                    "quote": quote,
                    "name": name.split()[0],
                    "role": role,
                }
            )
        if not normalized_items:
            normalized_items = [
                {
                    "quote": f"Always leave {site_name} looking good.",
                    "name": "Sam",
                }
            ]
        return {
            "heading": _human_text(props.get("heading"), fallback="Reviews"),
            "items": normalized_items,
        }

    if section_type == "cta":
        heading = _human_text(props.get("heading"), fallback=f"Visit {site_name}")
        if not heading or _looks_ai_copy(heading):
            heading = f"Visit {site_name}"
        cta = _human_text(props.get("ctaLabel"), fallback="Call us")
        if cta and _looks_ai_copy(cta):
            cta = "Call us"
        return {
            "heading": heading,
            "body": _human_text(props.get("body")),
            "ctaLabel": cta,
            "ctaHref": _optional_str(props.get("ctaHref")),
        }

    if section_type == "contact":
        brief = fallback_contact or {}
        social = _normalize_social(props.get("social"), brief)
        result = {
            "heading": _human_text(props.get("heading"), fallback="Contact") or "Contact",
            "address": _optional_str(props.get("address")) or _optional_str(brief.get("address")),
            "phone": _optional_str(props.get("phone")) or _optional_str(brief.get("phone")),
            "email": _optional_str(props.get("email")) or _optional_str(brief.get("email")),
            "hours": _optional_str(props.get("hours")) or _optional_str(brief.get("hours")),
            "mapEmbedUrl": _optional_str(props.get("mapEmbedUrl")),
        }
        if social:
            result["social"] = social
        return result

    if section_type == "footer":
        tagline = _human_text(props.get("tagline"))
        if tagline and _looks_ai_copy(tagline):
            tagline = None
        brief = fallback_contact or {}
        social = _normalize_social(props.get("social"), brief)
        links_in = props.get("links")
        links: list[dict[str, str]] = []
        if isinstance(links_in, list):
            for item in links_in:
                if not isinstance(item, dict):
                    continue
                label = str(item.get("label") or "").strip()
                href = str(item.get("href") or "").strip()
                if label and href:
                    links.append({"label": label, "href": href})
        result = {
            "tagline": tagline,
            "copyright": _optional_str(props.get("copyright")) or f"© {site_name}",
            "brandName": _human_text(props.get("brandName"), fallback=site_name),
            "links": links or None,
        }
        if social:
            result["social"] = social
        return result

    return props


_SOCIAL_KEYS = (
    "instagram",
    "facebook",
    "twitter",
    "linkedin",
    "tiktok",
    "youtube",
)


def _normalize_social(
    props_social: Any,
    brief: dict[str, Any],
) -> dict[str, str] | None:
    """Merge AI social props with owner brief (flat social fields on contact)."""
    nested = props_social if isinstance(props_social, dict) else {}
    social: dict[str, str] = {}
    for key in _SOCIAL_KEYS:
        value = _optional_str(nested.get(key)) or _optional_str(brief.get(key))
        if value:
            social[key] = value
    return social or None


_STORY_TAG_RE = re.compile(
    r"\[story:(front|offer|about|extra)\]",
    re.IGNORECASE,
)

# Story prototype tags → WebsiteConfig section types.
_STORY_ROLE_TO_SECTION = {
    "front": "hero",
    "offer": "services",
    "about": "about",
    "extra": "contact",
}


def _story_role_from_description(description: Any) -> str | None:
    match = _STORY_TAG_RE.search(str(description or ""))
    if not match:
        return None
    return match.group(1).lower()


def attach_media_ids(
    config: dict[str, Any],
    available_media_ids: list[str],
    *,
    video_media_ids: list[str] | None = None,
    media_items: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    Ensure image-heavy sections reference uploaded media when Gemini omits mediaIds.
    Only uses IDs from the allow-list (never invents).

    When media_items include [story:front|offer|about|extra] tags (story prototype),
    photos are distributed to the matching beats — not only the hero.
    """
    if not available_media_ids and not video_media_ids:
        return config

    data = deepcopy(config)
    sections = data.get("sections")
    if not isinstance(sections, list):
        return data

    video_set = {str(mid) for mid in (video_media_ids or []) if mid}
    video_pool = [mid for mid in (video_media_ids or []) if mid]
    allow = {str(mid) for mid in available_media_ids if mid}

    # Build story-tagged pools when descriptions are available.
    by_role: dict[str, list[str]] = {
        "front": [],
        "offer": [],
        "about": [],
        "extra": [],
    }
    untagged: list[str] = []
    seen: set[str] = set()

    for item in media_items or []:
        if not isinstance(item, dict):
            continue
        mid = str(item.get("id") or "").strip()
        if not mid or mid in video_set or mid not in allow or mid in seen:
            continue
        seen.add(mid)
        role = _story_role_from_description(item.get("description"))
        if role and role in by_role:
            by_role[role].append(mid)
        else:
            untagged.append(mid)

    for mid in available_media_ids:
        mid_s = str(mid)
        if mid_s and mid_s not in video_set and mid_s not in seen:
            untagged.append(mid_s)
            seen.add(mid_s)

    tagged_count = sum(len(v) for v in by_role.values())

    def _section(section_type: str) -> dict[str, Any] | None:
        for section in sections:
            if isinstance(section, dict) and section.get("type") == section_type:
                return section
        return None

    def _has_media(section: dict[str, Any] | None) -> bool:
        if not section:
            return False
        existing = section.get("mediaIds")
        return isinstance(existing, list) and any(str(x) for x in existing)

    if tagged_count > 0:
        # Story-aware placement: tagged photos win over Gemini's incomplete mediaIds.
        hero = _section("hero")
        if hero:
            assigned: list[str] = []
            if video_pool:
                assigned.append(video_pool.pop(0))
            if by_role["front"]:
                assigned.extend(by_role["front"])
            elif not _has_media(hero) and untagged:
                assigned.append(untagged.pop(0))
            elif _has_media(hero) and not by_role["front"]:
                assigned.extend(
                    [str(x) for x in (hero.get("mediaIds") or []) if x and str(x) not in video_set]
                )
            if assigned:
                hero["mediaIds"] = assigned

        services = _section("services")
        if services:
            offer_ids = by_role["offer"][:]
            if not offer_ids and not _has_media(services) and untagged:
                # Leave at least one untagged for about/contact when possible.
                take = max(1, len(untagged) - 2)
                offer_ids = [untagged.pop(0) for _ in range(take)]
            if offer_ids:
                services["mediaIds"] = offer_ids
                # Photo cards actually show the images (icon-grid ignores them).
                services["variant"] = "photo-cards"

        about = _section("about")
        if about:
            about_ids = by_role["about"][:]
            if not about_ids and not _has_media(about) and untagged:
                about_ids = [untagged.pop(0)]
            if about_ids:
                about["mediaIds"] = about_ids
                if about.get("variant") == "text-only":
                    about["variant"] = "fullscreen-image"

        contact = _section("contact")
        if contact:
            extra_ids = by_role["extra"][:]
            if not extra_ids and not _has_media(contact) and untagged:
                extra_ids = [untagged.pop(0)]
            if extra_ids:
                contact["mediaIds"] = extra_ids

        gallery = _section("gallery")
        assigned_all: set[str] = set()
        for section in sections:
            if not isinstance(section, dict):
                continue
            for mid in section.get("mediaIds") or []:
                assigned_all.add(str(mid))
        leftovers = [
            mid
            for mid in available_media_ids
            if mid not in assigned_all and mid not in video_set
        ]
        if gallery and not _has_media(gallery) and leftovers:
            gallery["mediaIds"] = leftovers
        return data

    # Legacy path (no story tags): hero → services → about → gallery → contact → cta
    image_pool = [mid for mid in available_media_ids if mid and mid not in video_set]
    priority = ("hero", "services", "about", "gallery", "contact", "cta")

    for wanted in priority:
        for section in sections:
            if not isinstance(section, dict) or section.get("type") != wanted:
                continue
            if _has_media(section):
                continue
            if wanted == "hero":
                assigned_hero: list[str] = []
                if video_pool:
                    assigned_hero.append(video_pool.pop(0))
                if image_pool:
                    assigned_hero.append(image_pool.pop(0))
                if assigned_hero:
                    section["mediaIds"] = assigned_hero
                continue
            if not image_pool:
                break
            if wanted in ("gallery", "services"):
                # Give services/gallery a generous share so showcase photos appear.
                if wanted == "gallery":
                    section["mediaIds"] = image_pool[:]
                    image_pool = []
                else:
                    take_n = max(1, min(len(image_pool), max(2, len(image_pool) // 2)))
                    section["mediaIds"] = [image_pool.pop(0) for _ in range(take_n)]
                    if len(section["mediaIds"]) >= 1:
                        section["variant"] = "photo-cards"
            else:
                section["mediaIds"] = [image_pool.pop(0)]

    return data


def _optional_str(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _human_text(value: Any, *, fallback: str | None = None) -> str | None:
    text = _optional_str(value)
    if text and _looks_ai_copy(text):
        text = None
    return text if text is not None else fallback


def _looks_ai_copy(text: str) -> bool:
    return bool(_AI_CLICHE_RE.search(text))


def _looks_invented_brand(headline: str, site_name: str) -> bool:
    """True when headline looks like a made-up brand instead of the owner name/offer."""
    h = re.sub(r"\s+", " ", headline.strip().lower())
    s = re.sub(r"\s+", " ", site_name.strip().lower())
    if not h or h == s or s in h:
        return False
    # Title-case multi-word slogans that never mention the business.
    words = h.split()
    if len(words) >= 3 and h.istitle() and "&" in h:
        return True
    return False


def _list_of_dicts(value: Any) -> list[dict[str, Any]]:
    if not isinstance(value, list):
        return []
    return [item for item in value if isinstance(item, dict)]


def _normalize_service_items(value: Any) -> list[dict[str, Any]]:
    """Accept Gemini objects or plain strings for services.items."""
    if not isinstance(value, list):
        return []

    normalized_items: list[dict[str, Any]] = []
    for item in value:
        if isinstance(item, str):
            name = item.strip()
            if name:
                normalized_items.append({"name": name, "description": None, "price": None})
            continue
        if not isinstance(item, dict):
            continue
        name = str(
            item.get("name")
            or item.get("title")
            or item.get("service")
            or item.get("label")
            or ""
        ).strip()
        if not name:
            continue
        description = _optional_str(item.get("description") or item.get("details"))
        if description and _looks_ai_copy(description):
            description = None
        normalized_items.append(
            {
                "name": name,
                "description": description,
                "price": _optional_str(item.get("price")),
            }
        )
    return normalized_items


def _services_from_brief(services: list[str] | None) -> list[dict[str, Any]]:
    if not services:
        return []
    items: list[dict[str, Any]] = []
    for raw in services:
        name = str(raw).strip()
        if not name:
            continue
        items.append(
            {
                "name": name,
                "description": None,
                "price": None,
            }
        )
    return items
