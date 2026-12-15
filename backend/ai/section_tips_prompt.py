"""Prompt for short, section-scoped studio tips (advice only)."""

from __future__ import annotations

import json
from typing import Any


_EDITOR_MOVES = (
    "layout variant (only from allowedVariants)",
    "replace or crop the photo (cover vs contain, top/center/bottom)",
    "heading / subheading length — describe the problem, do not write replacement words",
    "button label length or hide extra buttons",
    "alignment (left / center / right)",
    "section height",
    "photo dimming (media veil)",
    "phone-only photo or crop, if they are on phone preview",
)


def build_section_tips_prompt(
    *,
    section_type: str,
    section_title: str | None = None,
    business_name: str | None = None,
    business_type: str | None = None,
    template_id: str | None = None,
    variant: str | None = None,
    preview_device: str | None = None,
    photo_count: int = 0,
    video_count: int = 0,
    allowed_variants: list[str] | None = None,
    present_section_types: list[str] | None = None,
    editor_state: dict[str, Any] | None = None,
    has_reference: bool = False,
    has_section_snapshot: bool = False,
) -> str:
    name = (business_name or "this business").strip() or "this business"
    title = (section_title or section_type).strip() or section_type
    moves = "; ".join(_EDITOR_MOVES)
    lines = [
        "You coach an owner inside SiteCraft’s catalog editor (locked layouts, no custom CSS).",
        "Return ONLY JSON:",
        '{ "tips": ["short tip", "short tip"] }',
        "",
        "Write 2 or 3 tips. Each is one sentence, under 180 characters.",
        "Each tip must be ONE concrete editor action the owner can do now.",
        f"Allowed actions: {moves}.",
        "Do NOT write replacement headlines, subheads, or button copy.",
        "Do NOT invent HTML, CSS, JSX, hex colors, or media IDs.",
        "Do NOT suggest a layout variant unless it is in allowedVariants.",
        "Do NOT talk about other sections or adding new pages.",
        "Skip vague advice (keep it short, make it pop, match the vibe).",
        "Name the control: e.g. switch layout to split-right, set photo fit to contain, crop phone photo to top.",
        "",
        f'Section type: "{section_type}"',
        f'Section name: "{title}"',
        f'Business: "{name}"',
        f"Current layout variant: {variant or '(unknown)'}",
        f"Photos on this section: {photo_count}; videos: {video_count}",
    ]
    if business_type:
        lines.append(f"Business type: {business_type}")
    if template_id:
        lines.append(f"Site recipe: {template_id}")
    if preview_device:
        lines.append(f"Owner is previewing: {preview_device}")
    if allowed_variants:
        lines.append("allowedVariants: " + ", ".join(allowed_variants))
    if present_section_types:
        lines.append("Already on the page: " + ", ".join(present_section_types))
    if editor_state:
        lines.append("Current editor fields: " + json.dumps(editor_state, separators=(",", ":")))
    if has_reference and has_section_snapshot:
        lines.append(
            "Image 1 is the owner’s reference website. Image 2 is THIS section as rendered. "
            "Point at the biggest visual gap they can fix with an allowed action "
            "(crop, layout, photo, length, alignment) — not a redesign."
        )
    elif has_reference:
        lines.append(
            "The attached image is the owner’s reference website. "
            "Suggest how THIS section should get closer using allowed actions only."
        )
    elif has_section_snapshot:
        lines.append(
            "The attached image is THIS rendered section. "
            "Suggest the most useful allowed editor action."
        )
    else:
        lines.append("No photos attached. Tip from current editor fields and allowedVariants only.")
    return "\n".join(lines)
