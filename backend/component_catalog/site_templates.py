"""Whole-site template recipes — keep in sync with frontend/lib/templates/site-templates.ts."""

from __future__ import annotations

from typing import Any

CURRENT_TEMPLATE_VERSION = 3

SITE_TEMPLATE_IDS = (
    "auto-detail",
    "cafe-hospitality",
    "beauty-care",
    "home-trades",
    "fitness-wellness",
    "professional-services",
    "essential",
)

# Legacy IDs from earlier abstract templates → business categories.
LEGACY_TEMPLATE_ALIASES: dict[str, str] = {
    "noir-cinematic": "auto-detail",
    "atelier-editorial": "beauty-care",
    "quiet-minimal": "cafe-hospitality",
    "clear-professional": "professional-services",
    "momentum": "auto-detail",
    "sunday-table": "cafe-hospitality",
    "heritage": "cafe-hospitality",
    "form-finish": "beauty-care",
    "form-and-finish": "beauty-care",
    "groundwork": "home-trades",
    "fieldstone": "professional-services",
}

# Default template when only a design style is known.
DEFAULT_TEMPLATE_BY_STYLE: dict[str, str] = {
    "luxury": "beauty-care",
    "minimal": "cafe-hospitality",
    "professional": "professional-services",
    "modern": "home-trades",
    "playful": "cafe-hospitality",
    "ai-choose": "auto-detail",
}

SITE_TEMPLATES: dict[str, dict[str, Any]] = {
    "auto-detail": {
        "id": "auto-detail",
        "label": "Auto & Detailing",
        "category": "Auto / service shop",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "luxury",
        "sections": [
            {
                "type": "navbar",
                "variant": "transparent-overlay",
                "slotVariants": ["transparent-overlay", "floating-pill"],
            },
            {
                "type": "hero",
                "variant": "fullscreen-image",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "fullscreen-image",
                    "luxury-centered",
                    "video-background",
                    "split-right",
                    "centered",
                ],
                "minImages": 1,
                "fallbackVariant": "centered",
            },
            {
                "type": "about",
                "variant": "fullscreen-image",
                "slotVariants": [
                    "fullscreen-image",
                    "image-right",
                    "image-left",
                    "text-only",
                ],
                "minImages": 2,
                "fallbackVariant": "image-right",
                "optional": True,
            },
            {
                "type": "services",
                "variant": "photo-cards",
                "slotVariants": ["photo-cards", "icon-grid", "cards", "list"],
                "minImages": 1,
                "fallbackVariant": "icon-grid",
                "optional": True,
            },
            {
                "type": "gallery",
                "variant": "featured",
                "slotVariants": ["featured", "grid", "hover-captions"],
                "optional": True,
                "minImages": 2,
                "fallbackVariant": "grid",
            },
            {
                "type": "testimonials",
                "variant": "featured-quote",
                "slotVariants": ["featured-quote", "cards"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "split",
                "slotVariants": ["split", "map-right", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "mega-columns",
                "slotVariants": ["mega-columns", "minimal-inline", "basic"],
            },
        ],
    },
    "cafe-hospitality": {
        "id": "cafe-hospitality",
        "label": "Cafe & Food",
        "category": "Cafe / restaurant",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "minimal",
        "sections": [
            {
                "type": "navbar",
                "variant": "transparent-overlay",
                "slotVariants": ["transparent-overlay", "floating-pill", "minimal-center"],
            },
            {
                "type": "hero",
                "variant": "fullscreen-image",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "fullscreen-image",
                    "video-background",
                    "split-left",
                    "typographic-only",
                ],
                "minImages": 1,
                "fallbackVariant": "typographic-only",
            },
            {
                "type": "about",
                "variant": "fullscreen-image",
                "slotVariants": [
                    "fullscreen-image",
                    "image-right",
                    "image-left",
                    "text-only",
                ],
                "minImages": 2,
                "fallbackVariant": "image-right",
                "optional": True,
            },
            {
                "type": "services",
                "variant": "photo-cards",
                "slotVariants": ["photo-cards", "list", "cards", "icon-grid"],
                "minImages": 1,
                "fallbackVariant": "list",
                "optional": True,
            },
            {
                "type": "gallery",
                "variant": "grid",
                "slotVariants": ["grid", "masonry", "featured"],
                "optional": True,
                "minImages": 2,
                "fallbackVariant": "grid",
            },
            {
                "type": "testimonials",
                "variant": "cards",
                "slotVariants": ["cards", "featured-quote"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "split",
                "slotVariants": ["split", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "mega-columns",
                "slotVariants": ["mega-columns", "minimal-inline", "basic"],
            },
        ],
    },
    "beauty-care": {
        "id": "beauty-care",
        "label": "Beauty & Care",
        "category": "Barber / salon / spa",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "luxury",
        "sections": [
            {
                "type": "navbar",
                "variant": "transparent-overlay",
                "slotVariants": ["transparent-overlay", "floating-pill", "minimal-center"],
            },
            {
                "type": "hero",
                "variant": "fullscreen-image",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "fullscreen-image",
                    "luxury-centered",
                    "video-background",
                    "split-left",
                    "centered",
                ],
                "minImages": 1,
                "fallbackVariant": "centered",
            },
            {
                "type": "about",
                "variant": "fullscreen-image",
                "slotVariants": [
                    "fullscreen-image",
                    "image-right",
                    "founder-portrait",
                    "text-only",
                ],
                "minImages": 2,
                "fallbackVariant": "image-right",
                "optional": True,
            },
            {
                "type": "services",
                "variant": "photo-cards",
                "slotVariants": ["photo-cards", "cards", "icon-grid", "list"],
                "minImages": 1,
                "fallbackVariant": "cards",
                "optional": True,
            },
            {
                "type": "pricing",
                "variant": "cards",
                "slotVariants": ["cards", "simple-list"],
                "optional": True,
            },
            {
                "type": "gallery",
                "variant": "grid",
                "slotVariants": ["grid", "featured", "masonry"],
                "optional": True,
                "minImages": 2,
                "fallbackVariant": "grid",
            },
            {
                "type": "testimonials",
                "variant": "featured-quote",
                "slotVariants": ["featured-quote", "cards"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "split",
                "slotVariants": ["split", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "mega-columns",
                "slotVariants": ["mega-columns", "minimal-inline"],
            },
        ],
    },
    "home-trades": {
        "id": "home-trades",
        "label": "Home & Trades",
        "category": "Plumber / HVAC / cleaning",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "modern",
        "sections": [
            {
                "type": "navbar",
                "variant": "split-logo",
                "slotVariants": ["split-logo", "minimal-center"],
            },
            {
                "type": "hero",
                "variant": "split-right",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "video-background",
                    "split-right",
                    "split-left",
                    "centered",
                ],
                "minImages": 1,
                "fallbackVariant": "centered",
            },
            {
                "type": "about",
                "variant": "image-left",
                "slotVariants": ["image-left", "image-right", "text-only"],
                "optional": True,
            },
            {
                "type": "services",
                "variant": "icon-grid",
                "slotVariants": ["icon-grid", "cards", "list"],
                "optional": True,
            },
            {
                "type": "pricing",
                "variant": "cards",
                "slotVariants": ["cards", "simple-list"],
                "optional": True,
            },
            {
                "type": "gallery",
                "variant": "grid",
                "slotVariants": ["grid", "featured", "masonry"],
                "optional": True,
                "minImages": 2,
                "fallbackVariant": "grid",
            },
            {
                "type": "testimonials",
                "variant": "cards",
                "slotVariants": ["cards", "featured-quote"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "map-right",
                "slotVariants": ["map-right", "split", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "mega-columns",
                "slotVariants": ["mega-columns", "basic"],
            },
        ],
    },
    "fitness-wellness": {
        "id": "fitness-wellness",
        "label": "Fitness & Wellness",
        "category": "Gym / yoga / training",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "modern",
        "sections": [
            {
                "type": "navbar",
                "variant": "transparent-overlay",
                "slotVariants": ["transparent-overlay", "floating-pill"],
            },
            {
                "type": "hero",
                "variant": "fullscreen-image",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "fullscreen-image",
                    "video-background",
                    "split-right",
                    "centered",
                ],
                "minImages": 1,
                "fallbackVariant": "centered",
            },
            {
                "type": "about",
                "variant": "fullscreen-image",
                "slotVariants": [
                    "fullscreen-image",
                    "image-left",
                    "image-right",
                    "text-only",
                ],
                "minImages": 2,
                "fallbackVariant": "image-left",
                "optional": True,
            },
            {
                "type": "services",
                "variant": "photo-cards",
                "slotVariants": ["photo-cards", "icon-grid", "cards", "list"],
                "minImages": 1,
                "fallbackVariant": "icon-grid",
                "optional": True,
            },
            {
                "type": "pricing",
                "variant": "cards",
                "slotVariants": ["cards", "simple-list"],
                "optional": True,
            },
            {
                "type": "gallery",
                "variant": "featured",
                "slotVariants": ["featured", "grid", "masonry"],
                "optional": True,
                "minImages": 2,
                "fallbackVariant": "grid",
            },
            {
                "type": "testimonials",
                "variant": "cards",
                "slotVariants": ["cards", "featured-quote"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "split",
                "slotVariants": ["split", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "mega-columns",
                "slotVariants": ["mega-columns", "minimal-inline"],
            },
        ],
    },
    "professional-services": {
        "id": "professional-services",
        "label": "Professional Services",
        "category": "Law / realty / consulting",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "professional",
        "sections": [
            {
                "type": "navbar",
                "variant": "split-logo",
                "slotVariants": ["split-logo", "minimal-center"],
            },
            {
                "type": "hero",
                "variant": "split-left",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "video-background",
                    "split-left",
                    "split-right",
                    "centered",
                ],
                "minImages": 1,
                "fallbackVariant": "centered",
            },
            {
                "type": "about",
                "variant": "image-right",
                "slotVariants": ["image-right", "text-only", "founder-portrait"],
                "optional": True,
            },
            {
                "type": "services",
                "variant": "icon-grid",
                "slotVariants": ["icon-grid", "cards", "list"],
                "optional": True,
            },
            {
                "type": "pricing",
                "variant": "cards",
                "slotVariants": ["cards", "simple-list"],
                "optional": True,
            },
            {
                "type": "testimonials",
                "variant": "featured-quote",
                "slotVariants": ["featured-quote", "cards"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "map-right",
                "slotVariants": ["map-right", "split", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "mega-columns",
                "slotVariants": ["mega-columns", "basic"],
            },
        ],
    },
    "essential": {
        "id": "essential",
        "label": "Essential",
        "category": "Limited media / simple",
        "version": CURRENT_TEMPLATE_VERSION,
        "style": "minimal",
        "sections": [
            {
                "type": "navbar",
                "variant": "minimal-center",
                "slotVariants": ["minimal-center", "floating-pill"],
            },
            {
                "type": "hero",
                "variant": "typographic-only",
                "preferVideoVariant": "video-background",
                "slotVariants": [
                    "typographic-only",
                    "centered",
                    "video-background",
                ],
                "minImages": 0,
                "fallbackVariant": "typographic-only",
            },
            {
                "type": "about",
                "variant": "text-only",
                "slotVariants": ["text-only", "image-right"],
                "optional": True,
            },
            {
                "type": "services",
                "variant": "cards",
                "slotVariants": ["cards", "list", "icon-grid"],
                "optional": True,
            },
            {
                "type": "cta",
                "variant": "banner",
                "slotVariants": ["banner", "simple"],
                "optional": True,
            },
            {
                "type": "contact",
                "variant": "split",
                "slotVariants": ["split", "simple"],
                "optional": True,
            },
            {
                "type": "footer",
                "variant": "minimal-inline",
                "slotVariants": ["minimal-inline", "basic"],
            },
        ],
    },
}


def resolve_template_id(
    template_id: str | None,
    style: str | None = None,
) -> str:
    if template_id and template_id in SITE_TEMPLATES:
        return template_id
    if template_id and template_id in LEGACY_TEMPLATE_ALIASES:
        return LEGACY_TEMPLATE_ALIASES[template_id]
    if style and style in DEFAULT_TEMPLATE_BY_STYLE:
        return DEFAULT_TEMPLATE_BY_STYLE[style]
    return "auto-detail"


def get_template(template_id: str | None, style: str | None = None) -> dict[str, Any]:
    resolved = resolve_template_id(template_id, style)
    return SITE_TEMPLATES[resolved]


def recipe_variant_for_type(
    template: dict[str, Any],
    section_type: str,
    *,
    image_count: int = 0,
    video_count: int = 0,
) -> str | None:
    for section in template.get("sections") or []:
        if section.get("type") != section_type:
            continue
        variant = str(section.get("variant") or "")
        prefer_video = section.get("preferVideoVariant")
        slot_variants = section.get("slotVariants") or []
        if (
            prefer_video
            and video_count > 0
            and (not slot_variants or prefer_video in slot_variants)
        ):
            return str(prefer_video)
        min_images = section.get("minImages")
        fallback = section.get("fallbackVariant")
        if (
            isinstance(min_images, int)
            and fallback
            and image_count < min_images
            and video_count == 0
        ):
            return str(fallback)
        if variant == "photo-triptych" and image_count < 2:
            return str(fallback or "luxury-centered")
        return variant or None
    return None


def template_section_order(template: dict[str, Any], selected: list[str] | None) -> list[str]:
    """Intersect owner-selected types with template recipe order; always keep hero+footer."""
    selected_set = {str(s).strip().lower() for s in (selected or []) if str(s).strip()}
    ordered: list[str] = []
    for section in template.get("sections") or []:
        section_type = str(section.get("type") or "")
        if not section_type:
            continue
        if selected_set:
            if section_type in ("hero", "footer"):
                ordered.append(section_type)
            elif section_type in selected_set:
                ordered.append(section_type)
        else:
            ordered.append(section_type)

    if selected_set:
        extras = [
            section_type
            for section_type in selected_set
            if section_type not in ordered and section_type not in ("hero", "footer")
        ]
        footer_index = ordered.index("footer") if "footer" in ordered else len(ordered)
        for offset, section_type in enumerate(extras):
            ordered.insert(footer_index + offset, section_type)

    if "hero" not in ordered:
        ordered.insert(0, "hero")
    if "footer" not in ordered:
        ordered.append("footer")

    seen: set[str] = set()
    result: list[str] = []
    for item in ordered:
        if item in seen:
            continue
        seen.add(item)
        result.append(item)
    return result


def get_site_templates_catalog() -> dict[str, Any]:
    return {
        "templateIds": list(SITE_TEMPLATE_IDS),
        "defaultByStyle": dict(DEFAULT_TEMPLATE_BY_STYLE),
        "legacyAliases": dict(LEGACY_TEMPLATE_ALIASES),
        "templates": [
            {
                "id": tpl["id"],
                "label": tpl["label"],
                "category": tpl.get("category"),
                "version": tpl.get("version", CURRENT_TEMPLATE_VERSION),
                "style": tpl["style"],
                "sections": [
                    {
                        "type": s["type"],
                        "variant": s["variant"],
                        "slotVariants": list(s.get("slotVariants") or [s["variant"]]),
                        "optional": bool(s.get("optional")),
                        "preferVideoVariant": s.get("preferVideoVariant"),
                    }
                    for s in tpl["sections"]
                ],
            }
            for tpl in SITE_TEMPLATES.values()
        ],
    }
