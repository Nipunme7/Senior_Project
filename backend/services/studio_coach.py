"""Build a step-by-step studio coaching plan (advice only)."""

from __future__ import annotations

from typing import Any

from ai.gemini_client import GeminiError, generate_website_config_json
from ai.studio_coach_prompt import build_studio_coach_prompt
from services.section_tips import _parse_image
from services.settings import Settings
from services.validation import ValidationError

_ALLOWED_TYPES = frozenset(
    {
        "navbar",
        "hero",
        "services",
        "about",
        "gallery",
        "contact",
        "pricing",
        "testimonials",
        "cta",
    }
)
_ALLOWED_ACTIONS = frozenset({"edit", "add"})


def _deterministic_plan(
    *,
    business_name: str,
    business_type: str | None,
    description: str | None,
    services: list[str] | None,
    inspiration_title: str | None,
    inspiration_hint: str | None,
    reference_rationale: str | None,
    present_types: list[str],
) -> dict[str, Any]:
    present = set(present_types)
    blob = " ".join(
        filter(
            None,
            [
                business_type,
                description,
                inspiration_hint,
                reference_rationale,
            ],
        )
    ).lower()
    brand = business_name.strip() or "your business"
    reference = (inspiration_title or "your reference").strip()

    wants_offer = bool(services) or any(
        token in blob
        for token in ("wine", "menu", "service", "offer", "product", "tour")
    )
    wants_story = any(
        token in blob for token in ("story", "family", "history", "about", "founded")
    )
    wants_gallery = any(
        token in blob for token in ("photo", "gallery", "vineyard", "interior")
    )

    middle: list[str] = []
    if wants_offer:
        middle.append("services")
    if wants_story:
        middle.append("about")
    if wants_gallery:
        middle.append("gallery")
    middle.append("contact")

    ordered: list[str] = []
    for item in ["navbar", "hero", *middle]:
        if item not in ordered:
            ordered.append(item)

    steps: list[dict[str, Any]] = []
    for section_type in ordered:
        exists = section_type in present
        action = "edit" if section_type in {"navbar", "hero"} or exists else "add"
        if section_type == "navbar":
            steps.append(
                {
                    "sectionType": "navbar",
                    "title": "Top menu first",
                    "action": "edit",
                    "goal": (
                        f"Match {reference}: set brand to “{brand}” and keep "
                        "2–4 clear menu buttons."
                    ),
                    "needs": [
                        "Final brand name spelling",
                        "Menu labels for the top bar",
                        "Solid Visit button target",
                    ],
                    "referenceHint": reference_rationale or inspiration_hint or "",
                }
            )
            continue
        if section_type == "hero":
            steps.append(
                {
                    "sectionType": "hero",
                    "title": "Main front page",
                    "action": "edit",
                    "goal": (
                        f"Build the first screen like {reference}: one strong "
                        "photo, short headline, clear next-step button."
                    ),
                    "needs": [
                        "1 hero photo",
                        "Headline (business name is fine)",
                        "Optional supporting line",
                        "Primary button text",
                    ],
                    "referenceHint": reference_rationale or inspiration_hint or "",
                }
            )
            continue

        titles = {
            "services": "Offer page",
            "about": "Story page",
            "gallery": "Gallery",
            "contact": "Visit page",
            "pricing": "Pricing",
            "testimonials": "Reviews",
            "cta": "Call to action",
        }
        needs_map = {
            "services": [
                "Offerings list",
                "1–2 product/work photos",
                "Short heading",
            ],
            "about": [
                "One true story paragraph",
                "Optional pull-quote",
                "1 place/people photo",
            ],
            "gallery": ["3–6 strong photos", "Short gallery heading"],
            "contact": [
                "Address, phone, hours",
                "Optional closing photo",
            ],
        }
        title = titles.get(section_type, section_type)
        steps.append(
            {
                "sectionType": section_type,
                "title": title,
                "action": action,
                "goal": (
                    f"{'Add' if action == 'add' else 'Polish'} {title} to "
                    f"continue matching {reference}."
                ),
                "needs": needs_map.get(
                    section_type,
                    ["Your copy", "Any photos for this page"],
                ),
                "referenceHint": reference_rationale or "",
            }
        )

    return {
        "summary": (
            f"We’ll walk {brand} toward {reference}: navbar → main page → "
            "the sections that fit your brief. You add real copy and photos; "
            "this coach only points the way."
        ),
        "steps": steps,
        "source": "deterministic",
    }


def _normalize_plan(raw: dict[str, Any], present_types: list[str]) -> dict[str, Any]:
    present = set(present_types)
    summary = str(raw.get("summary") or "").strip()[:400]
    steps_in = raw.get("steps")
    cleaned: list[dict[str, Any]] = []
    if isinstance(steps_in, list):
        for item in steps_in:
            if not isinstance(item, dict):
                continue
            section_type = str(item.get("sectionType") or "").strip()
            if section_type not in _ALLOWED_TYPES:
                continue
            action = str(item.get("action") or "").strip()
            if action not in _ALLOWED_ACTIONS:
                action = "edit" if section_type in present or section_type in {
                    "navbar",
                    "hero",
                } else "add"
            needs_raw = item.get("needs")
            needs: list[str] = []
            if isinstance(needs_raw, list):
                for need in needs_raw[:6]:
                    text = str(need or "").strip()
                    if text:
                        needs.append(text[:120])
            cleaned.append(
                {
                    "sectionType": section_type,
                    "title": str(item.get("title") or section_type).strip()[:64],
                    "action": action,
                    "goal": str(item.get("goal") or "").strip()[:280],
                    "needs": needs,
                    "referenceHint": str(item.get("referenceHint") or "").strip()[:280],
                }
            )

    # Enforce navbar → hero lead.
    if not cleaned or cleaned[0]["sectionType"] != "navbar":
        return {}
    if len(cleaned) < 2 or cleaned[1]["sectionType"] != "hero":
        return {}

    return {
        "summary": summary
        or "Follow these steps to match your reference, starting with navbar and main page.",
        "steps": cleaned,
        "source": "gemini",
    }


def build_studio_coach_plan(
    *,
    settings: Settings,
    business_name: str,
    business_type: str | None = None,
    description: str | None = None,
    services: list[str] | None = None,
    inspiration_title: str | None = None,
    inspiration_hint: str | None = None,
    reference_rationale: str | None = None,
    reference_image_data_url: str | None = None,
    present_types: list[str] | None = None,
    prefer_ai: bool = True,
) -> dict[str, Any]:
    present = [str(item) for item in (present_types or []) if item]
    fallback = _deterministic_plan(
        business_name=business_name,
        business_type=business_type,
        description=description,
        services=services,
        inspiration_title=inspiration_title,
        inspiration_hint=inspiration_hint,
        reference_rationale=reference_rationale,
        present_types=present,
    )

    if not prefer_ai or not settings.gemini_configured:
        return fallback

    images: list[dict[str, str]] = []
    if reference_image_data_url and reference_image_data_url.strip():
        try:
            mime, data = _parse_image(reference_image_data_url)
            images.append({"mime_type": mime, "data": data})
        except ValidationError:
            images = []

    prompt = build_studio_coach_prompt(
        business_name=business_name,
        business_type=business_type,
        description=description,
        services=services,
        inspiration_title=inspiration_title,
        inspiration_hint=inspiration_hint,
        reference_rationale=reference_rationale,
        present_types=present,
        has_reference_image=bool(images),
    )
    try:
        raw = generate_website_config_json(
            settings=settings,
            prompt=prompt,
            images=images or None,
            max_output_tokens=4096,
            thinking_level="LOW",
        )
        normalized = _normalize_plan(raw, present)
        if normalized.get("steps"):
            return normalized
    except GeminiError:
        return fallback
    return fallback
