"""Prompt for recommending a site recipe from an inspiration screenshot."""

from __future__ import annotations

import json
from typing import Any


def build_reference_recommend_prompt(
    *,
    business_name: str | None,
    business_type: str | None,
    category_hint: str | None,
    available_templates: list[dict[str, Any]],
) -> str:
    catalog = json.dumps(available_templates, separators=(",", ":"))
    lines = [
        "You help owners pick an approved website RECIPE from a reference screenshot.",
        "Do NOT invent HTML, CSS, JSX, or new layouts. Choose only from the template list.",
        "Do NOT copy logos, brand names, or proprietary photos from the screenshot.",
        "Return ONLY JSON with keys:",
        '{"templateId":"...","style":"luxury|minimal|modern|professional",'
        '"primaryColor":"#hex","secondaryColor":"#hex","accentColor":"#hex",'
        '"suggestedSections":["navbar","hero",...],'
        '"navHints":[{"label":"Offer","mode":"scroll","target":"services"},'
        '{"label":"Book","mode":"external","target":"https://..."}],'
        '"rationale":"one short sentence"}',
        "navHints mode must be scroll (in-page section type) or external (https URL).",
        "Prefer scroll targets: services, about, contact, gallery, pricing.",
        f"Available templates: {catalog}",
    ]
    if business_name:
        lines.append(f"Business name: {business_name}")
    if business_type:
        lines.append(f"Business type: {business_type}")
    if category_hint:
        lines.append(f"Category hint: {category_hint}")
    lines.append("Study the attached screenshot for mood, density, and imagery — then pick the closest recipe.")
    return "\n".join(lines)
