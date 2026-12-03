"""Prompt for Gemini multimodal theme-color recommendation (site look + photos)."""

from __future__ import annotations

from component_catalog.site_templates import get_template, resolve_template_id

# Design-style intent for WebsiteConfig theme.style — not photo-sampling alone.
_STYLE_GUIDANCE: dict[str, str] = {
    "luxury": (
        "Luxury site look: refined, premium, spare. Prefer deep/dark or soft ivory "
        "backgrounds with warm metal or muted champagne accents. Avoid loud neons."
    ),
    "minimal": (
        "Minimal site look: airy, calm, editorial. Prefer light neutrals / bone / fog "
        "backgrounds, quiet ink, restrained earth or muted accent. Keep it understated."
    ),
    "professional": (
        "Professional site look: trustworthy, clear, local-business. Prefer clean light "
        "or charcoal grounds, navy/slate ink, restrained blue/teal/olive accents."
    ),
    "modern": (
        "Modern site look: bold, simple, product-first. Prefer crisp contrast, one strong "
        "accent, and a contemporary but tasteful palette — not purple AI cliché."
    ),
}


def build_color_recommend_prompt(
    *,
    business_name: str,
    business_type: str | None = None,
    description: str | None = None,
    style: str | None = None,
    template_id: str | None = None,
    style_hint: str | None = None,
    image_count: int = 0,
) -> str:
    resolved_template_id = resolve_template_id(template_id, style)
    template = get_template(resolved_template_id, style)
    effective_style = str(style or template.get("style") or "modern").strip().lower()
    style_guide = _STYLE_GUIDANCE.get(
        effective_style,
        _STYLE_GUIDANCE["modern"],
    )

    lines = [
        "You pick a 3-color website theme for a small-business one-page site.",
        "",
        "Priority order (do not ignore):",
        "1) Overall website look / design style and site template (layout mood).",
        "2) Business type and description.",
        "3) Owner photos — use them to refine accents and atmosphere that still fit #1.",
        "",
        "Do NOT blindly sample the loudest colors from photos if they fight the site look.",
        "Example: luxury template + bright red packaging photo → keep a refined luxury base,",
        "and pull only a restrained accent from the photo (or skip it).",
        "",
        "Return ONLY this JSON shape:",
        "{",
        '  "primaryColor": "#RRGGBB",',
        '  "secondaryColor": "#RRGGBB",',
        '  "accentColor": "#RRGGBB",',
        '  "label": "short palette name",',
        '  "rationale": "1-2 sentences tying colors to site look AND photos/business"',
        "}",
        "",
        "Color roles (required):",
        "- primaryColor = page BACKGROUND",
        "- secondaryColor = main TEXT / ink (must contrast strongly with background)",
        "- accentColor = buttons / highlights (readable on background; distinct from ink)",
        "",
        "Rules:",
        "- Hex only (#RRGGBB), no RGB/HSL names.",
        "- Palette must feel coherent for the chosen website style first.",
        "- Photos may suggest accent/material cues (wood, brass, tile, greenery, paint)",
        "  but only when those cues support the site look.",
        "- Keep it tasteful for a local business site — not neon spam, not purple AI cliché.",
        "- Avoid pure #000000 / #FFFFFF unless the look clearly demands it.",
        "- Avoid identical or near-identical background and ink.",
        "",
        f"Design style: {effective_style}",
        f"Style guidance: {style_guide}",
        f'Site template: "{resolved_template_id}" — {template.get("label")} '
        f'({template.get("category")})',
    ]
    if style_hint:
        lines.append(f"Owner look hint: {style_hint}")
    lines.append(f'Business name: "{business_name}"')
    if business_type:
        lines.append(f"Business type: {business_type}")
    if description:
        lines.append(f"Description: {description}")
    if image_count > 0:
        lines.append(
            f"{image_count} photo(s) attached — refine accents/atmosphere from them "
            "without abandoning the website style above."
        )
    else:
        lines.append(
            "No photos attached — choose a safe professional palette for this "
            "style + business type."
        )
    return "\n".join(lines)
