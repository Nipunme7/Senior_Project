# Owner user flow (Phase 10 target)

**Status:** Guided section builder is the primary create path (see [guided-section-builder.md](guided-section-builder.md)).  
**Implementation:** Evolve existing `/owner/create` wizard; do not replace with a second app.

## End-to-end (guided)

1. **Login / draft** — Authenticated owner.
2. **Reference** — Curated look **or** upload a screenshot of a site they like. Backend recommends a versioned recipe + palette hints (never clones HTML).
3. **Adaptive brief** — Name, category, description, primary goal, contact facts, offerings. Questions adapt to reference/category. Never invent prices/reviews/hours.
4. **Navbar** — Overlay/solid from recipe slots. Each link: **scroll to section** or **external URL**. No multi-page tenant routes in MVP.
5. **Skeleton** — FastAPI assembles locked recipe draft + navbar decisions.
6. **Section studio** — Build one section at a time with live `SiteRenderer`. Media, AI enhance, copy, allowed variants, targeted regenerate. Advance when the beat is ready.
7. **Review / publish** — Full preview, then explicit publish. Failed publish leaves prior live config intact.
8. **Public** — `/site/[slug]` (subdomains later). No Gemini on public path.

Optional power action: full-site `/v1/sites/generate` to fill remaining sections.

## Decision authority

| Decision | Owner |
|----------|-------|
| Facts, content, media, publish | User / agency operator |
| Compatible recipes | Deterministic + reference recommendation |
| Final design | User or accepted recommendation |
| Section order / variants | Versioned template registry |
| Navbar scroll vs external | User |
| Copy / CTA wording | Gemini, user-editable |
| Final WebsiteConfig | FastAPI |
| Typography / spacing / responsive | Design system + React |

## Navbar MVP rule

Links are either:

- `#sectionId` — same-page scroll, or
- `https://…` — leave the page (booking, social, PDF).

True multi-page sites (`/about`, etc.) remain deferred.
