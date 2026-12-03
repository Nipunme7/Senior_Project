"""Prompt for Gemini multimodal phone crop / photo-focus recommendation."""

from __future__ import annotations


def build_focal_recommend_prompt(
    *,
    business_name: str,
    business_type: str | None = None,
    section_type: str | None = None,
    role_hint: str | None = None,
) -> str:
    biz = (business_type or "local business").strip()
    section = (section_type or "hero").strip()
    role = (role_hint or "").strip()

    lines = [
        "You choose object-position for a phone crop of one business photo.",
        "The same photo is shown full-bleed on a tall phone viewport (roughly 9:16)",
        "using CSS object-fit: cover. Edges will be cropped — pick where to pin focus.",
        "",
        "Return ONLY this JSON shape:",
        "{",
        '  "imagePosition": "top" | "center" | "bottom",',
        '  "rationale": "1 short sentence about the subject that must stay visible"',
        "}",
        "",
        "Rules:",
        '- "top" when the important subject is in the upper third (faces, signage, skyline labels).',
        '- "bottom" when the subject sits low (products on a table, shoes, floor details).',
        '- "center" when the subject is centered or the whole frame is balanced.',
        "- Prefer keeping faces, logos, bottles, storefronts, or hero products in frame.",
        "- Do NOT invent a new image, crop pixels, or suggest HTML/CSS beyond imagePosition.",
        "- imagePosition must be exactly one of: top, center, bottom.",
        "",
        f"Business: {business_name} ({biz})",
        f"Section: {section}",
    ]
    if role:
        lines.append(f"Photo role hint: {role}")
    lines.append("Study the attached image and choose the best phone focus.")
    return "\n".join(lines)
