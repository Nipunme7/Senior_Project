# Guided section-by-section builder

**Branch:** `feature/guided-section-builder`  
**Status:** In progress — evolves `/owner/create`, does not replace it with a second app.

## Intent

Owners build a one-page site **section by section** with a live preview. They start from a **visual reference** (curated look or uploaded screenshot). The wizard asks adaptive questions and lets them polish copy and media per beat before advancing.

## Flow

1. **Reference** — Curated inspiration cards and/or upload a screenshot of a site they like. Backend recommends `templateId`, style, and palette hints. Screenshots are **inspiration only** — never cloned into HTML/CSS/JSX.
2. **Adaptive brief** — Business name, category, goal, contact facts, offerings. Follow-ups depend on reference/category.
3. **Navbar** — Name each button and choose **main page** (scroll) or **another page**. Users never paste URLs. “Another page” means we create Offer / Story / Visit and open it in the studio for guided editing.
4. **Skeleton** — FastAPI assembles a locked `WebsiteConfig` from the recipe + those page choices (placeholders, no full-site Gemini dump).
5. **Section studio** — Edit one page at a time (navbar → main → any pages they asked for). AI checklist from the reference; upload photos; regenerate; continue.
6. **Review / publish** — Full preview, then existing publish path.

Full-site `/v1/sites/generate` remains available as a power action to fill remaining sections.

## Architecture rules preserved

- Humans design versioned recipes; AI fills content + media placement.
- React catalog + `SiteRenderer` render; no arbitrary AI markup.
- FastAPI owns Gemini, validation, and media ownership checks.
- One-page sites only: navbar scroll vs external links — not separate pages.

## APIs

| Endpoint | Role |
|----------|------|
| `POST /v1/sites/recommend-from-reference` | Multimodal → template/style/palette/nav hints |
| `POST /v1/sites/draft-skeleton` | Recipe skeleton + navbar decisions |
| `POST /v1/sites/regenerate-section` | Content-only replace of one section |
| `POST /v1/sites/enhance-image` | Per-beat photo polish (existing) |

## Non-goals (this phase)

- Multi-page routes / separate page configs
- Drag-and-drop layout
- Cloning proprietary screenshot layouts into code
