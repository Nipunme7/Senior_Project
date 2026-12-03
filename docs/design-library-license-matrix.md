# Design library — license & fitness audit

**Branch:** `feature/lmtlss-template-system`  
**Date:** November 29, 2026  
**Purpose:** Verify roadmap candidate sources before importing anything into the LMTLSS catalog.  
**Stack note:** This repo already uses **Tailwind CSS v4** and **Next.js 16**.

This is **not legal advice**. Re-check licenses on the vendor site before shipping substantial copied code. Keep MIT copyright notices when redistributing substantial portions.

---

## Summary verdict

| Source | License | OK for our website generator? | Notes |
|--------|---------|--------------------------------|-------|
| **HyperUI** | MIT | **Yes** — preferred | Copy/adapt HTML → our React variants. Tailwind **v4**. Commercial OK. Attribution appreciated, not required. |
| **Mamba UI** | MIT | **Yes** — foundation | Copy/adapt. Older Tailwind HTML; rework classes for v4. Commercial OK. |
| **Tailblocks** | MIT | **Yes** — foundation | Copy/adapt simple blocks. Keep MIT notice if substantial. |
| **Watermelon UI** (free registry) | MIT | **Yes — with care** | React + Tailwind v4 + shadcn-style. Fit is good; **do not bulk-install**. Adapt into *our* catalog contracts only. |
| **Freeframe free HTML** | MIT | **Yes — with care** | Free HTML/Tailwind OK to adapt. Keep `LICENSE.txt` if redistributing substantial source. Replace demo brands/photos. |
| **Freeframe paid / Next.js / premium** | Commercial | **No** | Explicitly forbids use in a **website builder / automated site generator**. Do not buy-and-import into LMTLSS. |
| **Storybook** | MIT | **Yes** (dev tool) | Optional internal catalog; not a design source. |
| **Lapa Ninja / SiteInspire / Land-book** | N/A (inspiration) | **Inspiration only** | No right to copy code, distinctive branding, or proprietary photos. |

**Bottom line:** Enough MIT sources work. Prefer **HyperUI + selective Watermelon blocks + original signature sections**. Use Freeframe **free HTML only** as structure reference. Never use Freeframe **paid** packs inside this generator.

---

## Per-source detail

### HyperUI — https://hyperui.dev / `markmead/hyperui`

- **License:** MIT (Copyright Mark Mead)
- **Use model:** Copy-paste components; no npm install required
- **Commercial:** Allowed
- **Tailwind:** v4 (matches this repo)
- **Fit for LMTLSS:** Strong for utility/marketing sections (nav, CTA, footer, contact layouts)
- **Caveats:** Some interactive bits use vanilla JS — rewrite with React. Some need `@tailwindcss/forms` / typography plugins. Once copied, you own/maintain the fork.

### Mamba UI — https://mambaui.com / `Microwawe/mamba-ui`

- **License:** MIT (Copyright 2020 Mamba UI)
- **Commercial:** Allowed; credit not required
- **Fit:** Good HTML/Tailwind starting points for heroes, services, footers
- **Caveats:** Older Tailwind idioms; expect class cleanup for v4. Treat as layout skeleton, not drop-in React.

### Tailblocks — https://tailblocks.cc / `mertJF/tailblocks`

- **License:** MIT (Copyright 2020 Mert Cukuren)
- **Commercial / client work:** Allowed with license notice on substantial copies
- **Fit:** Simple section blocks
- **Caveats:** Visually dated vs modern editorial sites; use sparingly as structure, not final art direction.

### Watermelon UI — https://ui.watermelon.sh / `WatermelonCorp/watermellon-registry`

- **License:** MIT (registry reports MIT)
- **Commercial:** Site claims free commercial use
- **Stack:** React, TypeScript, Tailwind v4, shadcn registry install path
- **Fit:** Closest to our React world; useful for FAQ accordion, nav, CTA patterns
- **Caveats:**
  - shadcn CLI install assumes their conventions — **do not dump their tree into `site-sections/`**
  - Map into existing `WebsiteConfig` props + `componentMap` IDs
  - Still verify each block’s LICENSE file when copying

### Freeframe — https://freeframe.dev / `empeeryal/freeframe-templates`

| Tier | License | Website-generator use |
|------|---------|------------------------|
| Free HTML (+ free Tailwind downloads) | MIT | Allowed to modify/combine for commercial/client sites. Keep license if redistributing source. |
| Paid / Premium / paid Next.js–Astro–Nuxt–WP | Freeframe Commercial License | **Forbidden** in products that let others create sites from the template (builders, generators, marketplaces). |

**For LMTLSS:** Only study/adapt **free MIT HTML**. Do not purchase premium Freeframe for the generator. Do not vendor whole Freeframe templates as selectable tenant themes.

### Storybook — https://storybook.js.org

- **License:** MIT
- **Role:** Optional `/studio` alternative for approving variants in isolation
- **Not** a source of marketing layouts

### Inspiration galleries (Lapa, SiteInspire, Land-book)

- Use for **composition references** and screenshots in `design-library/*/reference-*.png`
- Do **not** copy HTML/CSS or distinctive brand assets
- Record reference URLs in each section’s `specification.md`

---

## Compatibility with our architecture

Safe pattern (matches PRD / AGENTS):

1. Human approves a composition (reference screenshots).
2. Implement or adapt into **our** React section variant under `frontend/components/site-sections/`.
3. Register variant ID in FE + BE catalogs.
4. Wire only through `WebsiteConfig` + `SiteRenderer`.
5. Keep third-party MIT notices in `docs/third-party-notices.md` (create when first substantial copy lands).

Unsafe patterns:

- Bulk-importing a UI kit as runtime dependency that AI can freely compose
- Shipping Freeframe **paid** Next.js templates as generator output
- Treating inspiration-site screenshots as redistributable assets

---

## Recommended sourcing order (after Phase 9/10 approval)

1. **HyperUI** — utility sections under MIT + Tailwind v4  
2. **Selective Watermelon free blocks** — only when a React pattern saves time  
3. **Mamba / Tailblocks** — optional layout sketches  
4. **Original signature heroes** for Sunday Table / Heritage / Groundwork  
5. **Freeframe free HTML** — whole-page structure reference only  
6. **Never** Freeframe paid packs inside the generator  

---

## Immediate next steps on this branch

1. Finish Phase 9 inventory/audit of *our* existing variants (no bulk imports yet).  
2. Phase 10 contracts (content-only Gemini, versioned recipes).  
3. Only then adapt MIT pieces needed for the first three templates.

**No packages were installed into the app by this audit.**
