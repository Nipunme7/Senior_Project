"""Allowed component types and variants for AI and API validation."""

from __future__ import annotations

DESIGN_STYLES = (
    "luxury",
    "minimal",
    "modern",
    "professional",
    "playful",
    "ai-choose",
)

SECTION_TYPES = (
    "navbar",
    "hero",
    "about",
    "services",
    "pricing",
    "gallery",
    "testimonials",
    "cta",
    "contact",
    "footer",
)

VARIANTS_BY_TYPE: dict[str, tuple[str, ...]] = {
    "navbar": (
        "minimal-center",
        "split-logo",
        "floating-pill",
        "transparent-overlay",
    ),
    "hero": (
        "centered",
        "split-left",
        "split-right",
        "fullscreen-image",
        "video-background",
        "editorial-oversized",
        "editorial-offset",
        "luxury-centered",
        "photo-triptych",
        "typographic-only",
    ),
    "about": (
        "text-only",
        "image-left",
        "image-right",
        "fullscreen-image",
        "editorial-story",
        "founder-portrait",
        "manifesto",
    ),
    "services": (
        "cards",
        "list",
        "icon-grid",
        "bento",
        "photo-cards",
        "numbered-list",
        "alternating-rows",
    ),
    "pricing": ("cards", "simple-list"),
    "gallery": (
        "grid",
        "masonry",
        "featured",
        "editorial-tiles",
        "asymmetric-grid",
        "lookbook",
        "hover-captions",
    ),
    "testimonials": ("cards", "featured-quote"),
    "cta": ("simple", "banner", "image-background"),
    "contact": ("simple", "split", "map-right"),
    "footer": (
        "basic",
        "mega-columns",
        "editorial-wordmark",
        "minimal-inline",
    ),
}


def get_component_catalog() -> dict:
    """Public catalog payload for clients and future AI prompts."""
    from component_catalog.site_templates import get_site_templates_catalog

    return {
        "designStyles": list(DESIGN_STYLES),
        "sectionTypes": list(SECTION_TYPES),
        "variantsByType": {
            section_type: list(variants)
            for section_type, variants in VARIANTS_BY_TYPE.items()
        },
        "siteTemplates": get_site_templates_catalog(),
    }
