"""Prompt for Gemini studio coaching plan (advice only — no site content)."""

from __future__ import annotations


def build_studio_coach_prompt(
    *,
    business_name: str,
    business_type: str | None = None,
    description: str | None = None,
    services: list[str] | None = None,
    inspiration_title: str | None = None,
    inspiration_hint: str | None = None,
    reference_rationale: str | None = None,
    present_types: list[str] | None = None,
    has_reference_image: bool = False,
) -> str:
    present = ", ".join(present_types or []) or "(none yet)"
    lines = [
        "You are a website studio coach for a controlled one-page small-business builder.",
        "Return ONLY JSON with this shape:",
        "{",
        '  "summary": "1-2 sentences about the path",',
        '  "steps": [',
        "    {",
        '      "sectionType": "navbar|hero|services|about|gallery|contact|pricing|testimonials|cta",',
        '      "title": "short step title",',
        '      "action": "edit|add",',
        '      "goal": "what the owner should achieve this step",',
        '      "needs": ["concrete things to gather or write"],',
        '      "referenceHint": "optional note tying to the reference look"',
        "    }",
        "  ]",
        "}",
        "",
        "Rules:",
        "- First step MUST be navbar; second MUST be hero (main front page).",
        "- Then recommend only sections that help match the reference + brief.",
        "- Only use catalog sectionType values from the list above — never invent new types.",
        "- action=edit if that section already exists; action=add if missing.",
        "- Do NOT write website copy, headlines, HTML, CSS, JSX, colors, or media IDs.",
        "- Do NOT invent photos. needs[] should list what the owner should bring.",
        "- Keep needs concrete and short (3–5 items max per step).",
        "- Prefer local-business realism over marketing fluff.",
        "",
        f'Business name: "{business_name}"',
        f"Sections already on the draft: {present}",
    ]
    if business_type:
        lines.append(f"Business type: {business_type}")
    if description:
        lines.append(f"Owner brief: {description}")
    if services:
        lines.append("Services listed: " + ", ".join(services))
    if inspiration_title:
        lines.append(f"Reference look name: {inspiration_title}")
    if inspiration_hint:
        lines.append(f"Reference direction: {inspiration_hint}")
    if reference_rationale:
        lines.append(f"Reference match note: {reference_rationale}")
    if has_reference_image:
        lines.append(
            "The attached image is the owner’s reference website screenshot. "
            "Recommend add/edit steps that match the sections that kind of one-page "
            "site would need, using only our catalog types."
        )
    return "\n".join(lines)
