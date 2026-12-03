"""Prompt for multimodal visual QA — returns compact patches, not a full config."""

from __future__ import annotations

import json
from typing import Any


def build_visual_qa_prompt(
    *,
    config: dict[str, Any],
    template_id: str | None = None,
) -> str:
    locked = template_id or (config.get("theme") or {}).get("templateId")
    # Slim inventory for the model — full props stay in Current WebsiteConfig.
    inventory = []
    for section in config.get("sections") or []:
        if not isinstance(section, dict):
            continue
        inventory.append(
            {
                "id": section.get("id"),
                "type": section.get("type"),
                "variant": section.get("variant"),
                "mediaIds": section.get("mediaIds") or [],
            }
        )

    return "\n".join(
        [
            "You are QA for a controlled small-business website generator.",
            "You receive (1) the current WebsiteConfig JSON and (2) a screenshot of the rendered page.",
            "",
            "Return ONLY a compact JSON patch object — NOT a full WebsiteConfig.",
            "Schema:",
            '{',
            '  "visualQaPassed": true,',
            '  "sectionPatches": [',
            '    {',
            '      "id": "hero_01",',
            '      "variant": "optional-new-variant-same-type",',
            '      "props": { "headline": "optional partial props to merge" },',
            '      "mediaIds": ["optional", "replacement", "list"]',
            "    }",
            "  ],",
            '  "notes": "brief reason"',
            "}",
            "",
            "Rules:",
            "- Prefer an empty sectionPatches array when the screenshot looks fine.",
            "- Patch only real problems: blank image panels, unreadable contrast, repeated photos,",
            "  orphaned CTAs, nonsense marketing filler.",
            "- Do NOT invent React/HTML/CSS. Do NOT add unknown section types.",
            "- Do NOT change section ids or add/remove whole sections.",
            f'- Keep theme.templateId locked as "{locked}".',
            "- Only use variants that already appear in the input or clearly match the same section type.",
            "- Preserve siteName, contact details, and social links unless clearly wrong.",
            "- Keep props patches small — only fields that must change.",
            "",
            "Section inventory:",
            json.dumps(inventory, separators=(",", ":")),
            "",
            "Current WebsiteConfig:",
            json.dumps(config, separators=(",", ":")),
        ]
    )
