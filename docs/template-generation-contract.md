# Template generation contract (Phase 10)

## Principle

**Humans design templates. Users choose (or accept a recommendation). AI writes content. React renders.**

Gemini must not invent layout, theme tokens, executable code, or unauthorized media.

## Concepts (keep separate)

| Concept | Meaning | Example |
|---------|---------|---------|
| Category | Business type | `cafe`, `plumber` |
| Template recipe | Versioned whole-site design | `cafe-hospitality` @ v1 / future `sunday-table` @ v1 |
| Theme / palette | Approved colors | curated 3-color palette |
| Content slots | Fields AI may fill | hero headline, about body |

Existing recipe IDs remain canonical until explicitly aliased/migrated. Roadmap family names (`Sunday Table`, `Heritage`, …) are design directions mapped onto recipes.

## Target Gemini request (content only)

```json
{
  "business": { "name": "...", "category": "...", "description": "...", "offerings": [] },
  "templateId": "cafe-hospitality",
  "templateVersion": 1,
  "slots": [
    { "id": "hero_01", "type": "hero", "fields": ["headline", "subheadline", "ctaLabel"] }
  ],
  "availableMedia": [{ "id": "m1", "kind": "image" }]
}
```

## Target Gemini response

```json
{
  "content": {
    "hero_01": { "headline": "...", "subheadline": "...", "ctaLabel": "Book now" }
  },
  "mediaAssignments": { "hero_01": ["m1"] }
}
```

## Deterministic builder (FastAPI)

1. Load approved recipe by `templateId` + `templateVersion`.
2. Resolve optional slots from reviewed content + media counts.
3. Call Gemini with allowed fields only.
4. Reject unknown slots/fields/media IDs.
5. Merge verified facts (phone, hours, prices) from user input — not AI guesses.
6. Force section order + variants from recipe.
7. Validate with Pydantic + ownership rules.
8. Save draft; bounded retry on format failures.

## Current vs target

| Behavior | Current | Target |
|----------|---------|--------|
| Prompt locks variants | Yes | Yes (stronger: AI never receives variant choice) |
| AI returns full sections | Yes | Content map only |
| `normalize` forces variants | Yes | Keep as safety net |
| `theme.templateVersion` | Missing → add | Required on new drafts |
| Recommendation engine | Implicit (category = recipe) | Filter by media/content then rank |

## Failure table (summary)

| Condition | Behavior |
|-----------|----------|
| No video | Still-image hero from recipe |
| No images | `essential` / typographic hero |
| No reviews | Omit testimonials |
| Invalid AI JSON | Retry; keep draft; surface error |
| Cross-tenant media | Reject |
| Old template version | Keep rendering saved config |

## Compatibility

- Persist `templateId` + `templateVersion` on theme.
- Registry updates must not silently redesign published sites.
- Frontend registry is not a security boundary.
