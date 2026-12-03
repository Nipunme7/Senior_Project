# AI Website Generation Platform

Project documentation for the frontend renderer, FastAPI backend, tests, and CI.

## Current status

Phases 1–8 are complete. The owner AI prototype is in progress:

1. Controlled React section catalog
2. Shared `SiteRenderer` for tenant sites
3. Vitest + React Testing Library
4. GitHub Actions, TypeDoc, and MkDocs
5. Supabase tables, RLS, client, and published-site reads
6. Media upload, media IDs, and Storage resolution
7. Vercel production deploy from `main` after CI
8. FastAPI validation, catalog, auth foundation, site APIs
9. Gemini full-site `WebsiteConfig` generation + validation gate
10. **Now:** Guided section builder — reference → brief → navbar → section studio → publish

Hardcoded public demos are removed; public sites come from published Supabase rows. Subdomains are **not** implemented yet.

## Planning docs

- [LMTLSS template system roadmap](LMTLSS_TEMPLATE_SYSTEM_ROADMAP.md) — primary quality + generation plan
- [What we have so far](what-we-have-so-far.md) — status snapshot
- [Design library license matrix](design-library-license-matrix.md) — MIT / commercial source audit
- [Current component inventory](current-component-inventory.md) — Phase 9 inventory
- [Template system audit](template-system-audit.md) — Phase 9 audit
- [Owner user flow](owner-user-flow.md) — Phase 10 target wizard
- [Guided section builder](guided-section-builder.md) — reference-first section studio
- [Template generation contract](template-generation-contract.md) — content-only AI contract
- [Template expansion](template-expansion.md) — older layout blueprints
- [Template gallery](template-gallery.html) — visual HTML reference for those layouts

## Local doc builds

```bash
pip install -r requirements-docs.txt
mkdocs serve
```

TypeScript API docs:

```bash
cd frontend
npm run docs:typedoc
```

FastAPI interactive docs (when the backend is running):

```text
http://localhost:8000/docs
```
