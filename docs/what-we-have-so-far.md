# What We Have So Far

**Last updated:** November 29, 2026  
**Active branch:** `feature/site-wide-templates` (large uncommitted / unmerged work on top of `main`)  
**Latest merged `main` milestone:** curated three-color palettes + owner generate prototype foundations (PRs through theme-color-palettes / section-editing / AI generation)

This document is a snapshot of the Senior Project as it exists today: architecture, completed phases, current feature work, gaps, and the agreed next direction.

---

## 1. One-sentence product

An AI-powered **one-page website generator for small businesses**, where AI fills structured `WebsiteConfig` data into a **fixed React component catalog**, FastAPI validates everything, Supabase stores it, and one shared renderer publishes many tenant sites.

---

## 2. Core architecture (unchanged source of truth)

```text
Owner brief + media + category template
        ↓
Next.js owner wizard
        ↓
FastAPI (Gemini prompts, normalize, validate)
        ↓
WebsiteConfig (structured JSON)
        ↓
Supabase (Postgres + Auth + Storage)
        ↓
SiteRenderer (catalog components only)
        ↓
Published site at /site/[slug]
```

### Non‑negotiable rules

| Rule | Meaning |
|------|---------|
| No arbitrary AI React/HTML/CSS/JS | AI only chooses approved section types + variants + props + media IDs |
| Component IDs are contracts | `hero`, `about`, `services`, … — never filenames like `HeroSection.tsx` |
| Backend owns trust | Gemini keys, validation, ownership, publish logic live in FastAPI |
| Supabase is the data layer | Postgres, Auth, Storage, RLS — no AWS/Firebase/Mongo for MVP |
| One app, many tenants | No per-business repos or deploys |
| MVP stays one-page | No ecommerce, payments, custom domains, drag-and-drop, multi-page |

Sources of truth: `PRD.md`, `docs/architecture.md`, `AGENTS.md`.

---

## 3. Tech stack

| Layer | Choices |
|-------|---------|
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | FastAPI, Pydantic, pytest |
| Data | Supabase PostgreSQL, Auth, Storage, RLS |
| AI | Google Gemini API |
| Hosting | Frontend on Vercel; FastAPI intended for Render (later) |
| Testing | Vitest + RTL (frontend); pytest + TestClient (backend) |
| Automation | GitHub Actions CI/CD, TypeDoc, MkDocs |

---

## 4. Completed phases (on / through `main`)

### Phase 1–2 — Controlled catalog + multi-site renderer

- Nine section types implemented as React components
- Central `componentMap` + shared `SiteRenderer`
- Typed `WebsiteConfig`
- Early demo configs (barber/cafe) proved multi-tenant rendering

### Phase 3 — Frontend testing

- Vitest + React Testing Library
- Protects registry, renderer, ordering, unknown components, variants, routes

### Phase 4 — CI/CD + docs automation

- GitHub Actions: install → lint → typecheck → Vitest → Next build → docs validation
- TypeDoc + MkDocs

### Phase 5 — Supabase foundation

- Migrations for sites / auth-backed ownership
- RLS
- Published-site reads from DB (hardcoded public demos removed from live `/site/[slug]`)

### Phase 6 — Media system

- Upload images + limited small videos (MP4/WebM)
- Media rows + storage paths under bucket `site-media`
- AI references **media IDs**, not raw URLs in generation contracts
- Public URL builder + signed URL path for public/owner loads

### Phase 6b — Frontend hosting CD

- Vercel project with `frontend/` root
- Deploy after CI on `main`
- Env needs `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Phase 7 — FastAPI backend

- Routes, schemas, validation, authorization foundation
- Site APIs
- Backend tests + CI extension

### Phase 8 — Gemini full-site generation

- FastAPI calls Gemini with catalog + constraints
- Returns structured `WebsiteConfig`
- Normalize + validate before persist
- Retries on some validation failures

### Owner generate prototype (merged foundations)

Owner flow exists conceptually and in code:

1. Login (`/owner/login`)
2. Business brief
3. Design direction / colors
4. Media upload
5. Generate via backend
6. Preview
7. Section editing hooks
8. Publish → public `/site/[slug]`

Still later per PRD: full subdomain cutover, richer version history, etc.

---

## 5. What lives where (repo map)

```text
Senior Project/
├── AGENTS.md                 # Agent / contributor rules
├── PRD.md                    # Product requirements
├── README.md                 # Quick start
├── docs/                     # MkDocs human docs
│   ├── architecture.md
│   ├── what-we-have-so-far.md  ← this file
│   ├── template-expansion.md   # planning / blueprints
│   └── ...
├── frontend/                 # Next.js app
│   ├── app/owner/            # login, create wizard, media, preview
│   ├── app/site/[slug]/      # public published sites
│   ├── components/site-sections/
│   ├── renderer/SiteRenderer.tsx + componentMap
│   ├── lib/templates/        # site-wide category recipes (branch work)
│   └── lib/types/website-config.ts
├── backend/                  # FastAPI
│   ├── ai/                   # prompts, Gemini client, normalize
│   ├── component_catalog/    # variants + site templates
│   ├── routes/               # sites, catalog, health
│   ├── schemas/
│   └── services/             # generation, validation, auth, visual QA
└── supabase/migrations/      # foundation + media + public bucket
```

---

## 6. Section catalog (implemented)

Stable section type IDs:

| Type | Role |
|------|------|
| `navbar` | Top navigation / brand |
| `hero` | First viewport |
| `about` | Story / who we are |
| `services` | What you offer |
| `pricing` | Optional price lists |
| `gallery` | Photo grid / lookbook |
| `testimonials` | Reviews |
| `cta` | Call to action band |
| `contact` | Address / phone / hours / social |
| `footer` | Closing chrome |

Each type has multiple **variants** (layout recipes). Application code owns the React implementations; AI may only pick allowed variant IDs.

Notable expansions on the current feature branch:

- Stronger hero set (fullscreen image, video-background, editorial, luxury-centered, …)
- Services variants (numbered-list, photo-cards, alternating-rows, …)
- Gallery variants (lookbook, asymmetric-grid, …)
- Navbar + social links support on contact/footer
- Footer variants including `minimal-inline` (safer than oversized editorial wordmarks)

---

## 7. Site-wide business-category templates (current branch)

**Status:** Implemented in working tree on `feature/site-wide-templates`; **not yet merged to `main`**.

Instead of letting AI freely mix unrelated section variants, generation locks a **whole-site recipe** via `theme.templateId`.

### The six categories

| ID | Label | Typical businesses |
|----|-------|--------------------|
| `auto-detail` | Auto & Detailing | detailing, tint, shops |
| `cafe-hospitality` | Cafe & Food | cafe, bakery, restaurant |
| `beauty-care` | Beauty & Care | barber, salon, spa |
| `home-trades` | Home & Trades | plumber, HVAC, cleaning |
| `fitness-wellness` | Fitness & Wellness | gym, yoga, training |
| `professional-services` | Professional Services | law, realty, consulting |

Each recipe defines:

- Section order
- Forced default variant per section
- Allowed on-brand `slotVariants` for post-generate editing
- Optional `preferVideoVariant: video-background` when video media exists
- Image count fallbacks (e.g. typography-only hero if no photos)

Kept in sync:

- Frontend: `frontend/lib/templates/site-templates.ts`
- Backend: `backend/component_catalog/site_templates.py`

Legacy abstract IDs (`noir-cinematic`, `quiet-minimal`, etc.) alias into these categories.

### Motion / polish (also on this branch)

- `SiteSectionMotion` — scroll reveal between sections
- Soft gradient **connectors** between content blocks
- Video hero with slow ken-burns + veil
- `prefers-reduced-motion` respected
- AI cliché scrubbing in `normalize.py` (strips “elevate / seamless / world-class …” style copy)

### Visual QA (branch)

- Snapshot → Gemini multimodal review → structured fix path before publish (service + prompt modules present)

---

## 8. Owner wizard (current UX)

Route: `/owner/create`

Typical steps:

1. Business brief (name, type, services, contact, socials)
2. Design direction + **business category template** + brand colors (curated 3-color palettes or custom)
3. Photos & video upload
4. Generate → preview → edit sections → publish

Public published sites: `/site/[slug]` (DB-backed only).

---

## 9. Media: why local and hosted can look different

This is a known pain point.

| Local expectation | Hosted / live public site |
|-------------------|---------------------------|
| Old demo JPGs under `frontend/public/demo/` looked polished | Live `/site/[slug]` uses **Supabase Storage** URLs from uploads |
| Local `.env` may resolve media correctly | Vercel needs correct `NEXT_PUBLIC_SUPABASE_*` |
| Preview may use different signing vs public URL paths | Missing `mediaIds` → silent placeholders (text-only hero, empty gallery) |

There is **no** `next/image` CDN optimization path explaining visual differences — sections use plain `<img>` / `<video>`.

**Implication:** quality is gated by **real uploaded assets + correct env**, not by the demo folder.

---

## 10. Testing & quality gates

### Frontend

```bash
cd frontend
npm run lint && npm run typecheck && npm run test && npm run build
```

Protects renderer, templates, variants, media validation helpers, etc.

### Backend

```bash
cd backend
pytest
```

Covers catalog, normalize, prompts, site templates, auth/sites, generation mocks, visual QA hooks.

### CI

GitHub Actions on relevant pushes / PRs into `main`. Do not merge with failing required checks.

---

## 11. What’s *not* done yet (MVP remaining / later)

| Item | Notes |
|------|------|
| Wildcard subdomains | Still route-based `/site/[slug]`; `business.platform.com` later |
| FastAPI production host | Render (or similar) finalize |
| Version history / rollback | Phase planned; foundation may be partial |
| Drag-and-drop editing | Explicitly out of MVP |
| Custom domains / ecommerce / payments | Out of MVP |
| Perfect visual parity across all categories | Current recipes are structural; **photos + craft** still dominate perceived quality |
| Merging `feature/site-wide-templates` | Large local diff still needs cleanup, review, PR |

---

## 12. Known quality lesson (why the next pivot)

Even with six category recipes, sites still felt **generic / “AI”** when:

- Media was weak, missing, or different between local vs hosted
- Variants were “correct” but not art-directed with real photography
- Copy scrubbing helped but couldn’t invent a strong visual identity alone

**Agreed next direction (owner decision):**

> Scratch inventing more abstract looks. The owner will personally provide **pictures** and **template references**. Engineering’s job is to **master those** — implement locked layouts and wire real assets carefully — not to keep expanding speculative template systems.

---

## 13. How to run locally (quick)

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

- Login: http://localhost:3000/owner/login  
- Create/generate: http://localhost:3000/owner/create  
- Published: http://localhost:3000/site/your-slug  

**Backend**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Set `NEXT_PUBLIC_API_URL=http://localhost:8000` for the frontend.

API docs: http://localhost:8000/docs

---

## 14. Branch / git snapshot

- **Stable integrated line:** `main` (hosting, FastAPI, Gemini generation, owner prototype foundations, color palettes)
- **Current work branch:** `feature/site-wide-templates`
- Includes (working tree): site template registry FE/BE, navbar/social expansions, hero/services/gallery polish, SiteRenderer motion, visual QA modules, wizard category UI, related tests

Before shipping: commit focused slices, open PR, pass CI, then merge.

---

## 15. Practical “state of the demo” checklist

Use this when presenting or testing:

- [ ] Supabase project configured; migrations applied (foundation + media + public bucket)
- [ ] Local `.env` and Vercel env both have matching public Supabase keys
- [ ] FastAPI running with Gemini key for generate
- [ ] Owner can login → create site → upload **real** photos/video → generate
- [ ] Preview shows media (Network tab: Supabase storage URLs, not 404)
- [ ] Publish → `/site/[slug]` shows same media
- [ ] Category template locks variants consistently (check `theme.templateId` in config)

---

## 16. Bottom line

**We have a real platform skeleton:** controlled React catalog, shared renderer, Supabase media + auth, FastAPI + Gemini generation with validation, owner generate/publish path, Vercel frontend CD, tests/CI/docs.

**We also have (in progress) site-wide business-category templates** meant to stop random layout roulette.

**Perceived quality is still limited by assets and art direction.** The next step is not more speculative templates — it is locking a small set of owner-provided photos + reference designs and implementing those to a high standard.
