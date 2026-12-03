# Implementation roadmap (active)

Canonical plan: [`LMTLSS_TEMPLATE_SYSTEM_ROADMAP.md`](LMTLSS_TEMPLATE_SYSTEM_ROADMAP.md).

## Progress on `feature/lmtlss-template-system`

| Roadmap phase | Status |
|---------------|--------|
| 9 Stabilize + audit | **Done** — inventory, audit, license matrix, tests green |
| 10 Flow + contracts | **Done (docs)** — owner flow + generation contract; AGENTS updated |
| 11 Design references | Next — source Sunday Table / Heritage / Groundwork with real media |
| 12 Section polish | Next after approved references |
| 13 Template families | Started — 6 categories + **Essential**; family aliases mapped |
| 14 Constrain AI | **In progress** — content-slot Gemini prompt + assemble; full-config fallback on retry |
| 15 Wizard reorder | **Partial** — media before look; auto-Essential when no photos |
| 16–17 QA + production | Later |

## Smallest next coding slice

1. Reorder owner wizard: media → template → brand → generate.  
2. Deterministic “recommend Essential when image_count === 0”.  
3. Content-slot Gemini response path behind a feature flag / dual normalize.  
4. Build design-library folders for first three families once photos arrive.
