# Template system audit (Phase 9)

**Branch:** `feature/lmtlss-template-system`  
**Date:** November 29, 2026

## Git / worktree

| Item | Value |
|------|-------|
| Branch | `feature/lmtlss-template-system` (from prior `feature/site-wide-templates` work) |
| Base on `main` | Includes Phases 1–8 + owner prototype + color palettes (through PR #12) |
| Working tree | Large uncommitted feature set: site templates FE/BE, navbar/social, motion, visual QA, wizard categories, roadmap docs |
| Destructive ops | None performed |

## Registry parity

| Check | Result |
|-------|--------|
| Section type IDs FE ↔ BE | Match (10 types) |
| Variant lists FE ↔ BE | Match (48 variants) |
| Template recipe IDs FE ↔ BE | Match (6 categories at audit time; `essential` added in follow-up) |
| Legacy aliases | Present both sides |
| Security boundary | Backend validation remains authoritative; FE catalog is UX + editor constraint only |

## Generation pipeline (current)

```text
Owner brief → FastAPI build_generation_prompt
  → Gemini JSON WebsiteConfig (still includes type/variant pairs locked by prompt)
  → normalize_ai_website_config (forces recipe variants)
  → attach_media_ids (video preferred on hero)
  → Pydantic + media ownership validation
  → draft save / preview via SiteRenderer
```

**Gap vs roadmap:** Gemini is still asked for full section objects. Variants are locked by prompt + normalize, but the long-term contract should be **content slots only** + deterministic assembly (Phase 14).

## Media path

```text
Upload → Supabase Storage site-media → media row (id, path, type)
Preview/public → signed URL preferred, public URL fallback
```

Risks: missing Vercel env; empty `mediaIds`; local demo JPGs not used by live `/site/[slug]`.

## Test results (executed this session)

| Suite | Result |
|-------|--------|
| Frontend Vitest | **50 passed** (12 files) |
| Backend pytest | **33 passed** |
| Lint / typecheck / Next build | Not re-run in this audit pass (recommend before PR) |
| Playwright screenshots | Not available (no approved media packs / studio routes yet) |

## Migration risks

1. Renaming 6 category IDs to roadmap family names without aliases breaks saved `theme.templateId`.
2. Changing Gemini to content-only without dual-read normalize breaks old cached drafts mid-rollout.
3. Adding semantic types (`menu`, `team`, …) without FE/BE + SiteRenderer updates fails validation or silently drops sections.
4. Freeframe **paid** templates must never enter the generator (commercial ban on site builders).

## Recommended PR strategy

1. Keep work on `feature/lmtlss-template-system`.
2. Commit in slices: (a) docs/audit/licenses, (b) template registry + Essential + versioning, (c) wizard/contracts wiring, (d) AI content-only assembly later.
3. Open PR into `main` only after lint/typecheck/build/pytest green.
4. Do not force-push or reset uncommitted work.

## Exit gate (Phase 9)

- [x] Baseline inventory recorded  
- [x] License matrix recorded (`docs/design-library-license-matrix.md`)  
- [x] Tests run and reported  
- [x] Reuse plan for first three families  
- [ ] Playwright screenshot gallery (deferred — needs media packs)  
- [ ] Human approval to begin Phase 11 design sourcing / Phase 12 component polish  
