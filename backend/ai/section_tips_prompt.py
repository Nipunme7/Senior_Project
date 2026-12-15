"""Prompt for short, section-scoped studio tips (advice only)."""

from __future__ import annotations


def build_section_tips_prompt(
    *,
    section_type: str,
    section_title: str | None = None,
    business_name: str | None = None,
    business_type: str | None = None,
    has_reference: bool = False,
    has_section_snapshot: bool = False,
) -> str:
    name = (business_name or "this business").strip() or "this business"
    title = (section_title or section_type).strip() or section_type
    lines = [
        "You are a website studio coach for a controlled one-page small-business builder.",
        "Return ONLY JSON:",
        '{ "tips": ["short tip", "short tip"] }',
        "",
        "Rules:",
        "- 2 to 4 tips. Each tip is one sentence, under 140 characters.",
        "- Tips must be for THIS section only — not the rest of the site.",
        "- Tell the owner what to change in the editor: photo, heading length, button, alignment, spacing.",
        "- Do NOT write website copy, headlines, HTML, CSS, JSX, media IDs, or hex palettes.",
        "- Do NOT invent facts about the business.",
        "- Prefer concrete, local-business advice over marketing fluff.",
        "",
        f'Section type: "{section_type}"',
        f'Section name: "{title}"',
        f'Business: "{name}"',
    ]
    if business_type:
        lines.append(f"Business type: {business_type}")
    if has_reference and has_section_snapshot:
        lines.append(
            "Image 1 is the owner’s inspiration screenshot. "
            "Image 2 is the current rendered section. Compare them."
        )
    elif has_reference:
        lines.append(
            "The attached image is the owner’s inspiration screenshot. "
            "Suggest how this section should match that look."
        )
    elif has_section_snapshot:
        lines.append(
            "The attached image is the current rendered section. "
            "Suggest the most useful edits for this block."
        )
    else:
        lines.append("No photos were attached. Give generic but useful editor tips for this section type.")
    return "\n".join(lines)
