# LMTLSS — Template System and AI Website Generation Roadmap

**Project:** Senior Project / LMTLSS Studio  
**Baseline:** Project status snapshot dated November 29, 2026  
**Active branch in snapshot:** `feature/site-wide-templates`  
**Document status:** Proposed implementation specification; repository audit required before implementation.

## 1. Purpose

Build a reliable AI-assisted generator of polished, primarily informational, one-page websites for local businesses. The platform must produce websites suitable for commercial delivery, not merely technically valid combinations of generic sections.

The guiding principle is: **Humans design the templates. Users choose a design or delegate the choice. AI creates content. React renders the website.**

Do not restart the project. Preserve the existing React catalog, SiteRenderer, WebsiteConfig, FastAPI, Gemini, Supabase, owner workflow, tests and deployment infrastructure. Improve visual quality and the generation contract incrementally.

### Scope

- Local business informational websites, including services, menus, products without checkout, portfolios, hours, locations, galleries and external booking links.
- One-page websites for the senior project MVP.
- Shared multi-tenant management platform; no dedicated backend or database per customer website by default.
- Agency-assisted creation first; self-service creation uses the same architecture.
- No arbitrary AI-generated HTML, CSS, JSX, JavaScript or new component implementations at runtime.
- No custom payments, ecommerce, drag-and-drop page builder or multi-page editing in this MVP. Custom domains and wildcard subdomains are later publishing milestones; do not silently expand the senior project scope.

## 2. Existing state and current blocker

The uploaded project snapshot reports the following. These are reported facts, not independently verified repository findings.

| Area | Reported state |
|---|---|
| Phases 1–2 | Controlled React catalog, typed WebsiteConfig, componentMap and SiteRenderer |
| Phase 3 | Vitest and React Testing Library tests |
| Phase 4 | GitHub Actions, TypeDoc, MkDocs |
| Phase 5 | Supabase database, authentication, ownership and RLS |
| Phase 6 | Image/video uploads, media IDs and storage URLs |
| Phase 6b | Vercel frontend deployment |
| Phase 7 | FastAPI schemas, APIs, authorization and tests |
| Phase 8 | Gemini structured full-site generation, normalization, validation and retry |
| Owner prototype | Login, business brief, design selection, uploads, generation, preview, edit and publish |
| Current feature branch | Six category recipes, frontend/backend registries, stronger hero/services/gallery variants, navbar/social/footer improvements, motion and visual QA foundations; not yet merged |
| Public rendering | `/site/[slug]`, database-backed published sites |
| Remaining infrastructure | Production FastAPI hosting, hosted media parity, branch integration; later subdomains and rollback |

The blocker is **visual quality and coherent art direction**, not the absence of an AI generation pipeline. Weak or missing photos, generic components, uncontrolled combinations and local/hosted asset differences can make otherwise valid sites look poor.

### Relevant paths (verify against repository)

```text
frontend/app/owner/
frontend/app/site/[slug]/
frontend/components/site-sections/
frontend/renderer/SiteRenderer.tsx
frontend/lib/types/website-config.ts
frontend/lib/templates/site-templates.ts
backend/ai/
backend/component_catalog/site_templates.py
backend/routes/
backend/schemas/
backend/services/
supabase/migrations/
PRD.md
AGENTS.md
docs/architecture.md
```

## 3. Final product decisions

| Decision | Owner |
|---|---|
| Business facts, services, prices, hours, contact information | User / agency operator |
| Category | User, assisted by extraction |
| Compatible templates | Deterministic recommendation service |
| Final design | User selection or explicit automatic recommendation |
| Section order, layout variants, defaults and fallbacks | Versioned template registry |
| Theme and palette | User selection from approved combinations |
| Typography, spacing and responsive layout | Design system and React components |
| Headlines, descriptions and CTA wording | Gemini, editable by user |
| Media classification and suggested placement | Gemini or deterministic rules, validated by backend |
| Final WebsiteConfig assembly | FastAPI |
| Publishing approval | User / agency operator |

Category, layout recipe and theme must be separate concepts. Category recommends a template; it does not permanently dictate a design. The generator must not make unrestricted combinations of variants or palettes.

## 4. User flow — approved target

The existing wizard should be evolved, not replaced. The target is six creation steps followed by preview, editing and publishing.

```mermaid
flowchart TD
 A[Login / create draft] --> B[1. Business brief]
 B --> C[2. Review facts and desired content]
 C --> D[3. Upload media]
 D --> E[4. Choose recommended template]
 E --> F[5. Choose brand identity]
 F --> G[6. Generate website]
 G --> H[Preview desktop and mobile]
 H --> I[Edit and refine]
 I --> J{Approve?}
 J -->|No| I
 J -->|Yes| K[Publish]
 K --> L[Public site]
```

### Step 1 — Business brief

Required: business name, category (or Other), natural-language description. Collect primary website goal (calls, visits, inquiries, external bookings, or showcasing work). Optional logo, existing website URL for reference, tone preference. Do not automatically scrape a URL in MVP unless explicitly supported.

Example: “We are a family-owned winery offering locally produced wines, tastings and private events.” Gemini may extract structured facts; the user must review them. Extraction is not permission to invent information.

### Step 2 — Review information and choose content

Display extracted facts in editable fields. Collect phone, email, address or service area, opening hours, social links and external CTA destinations as relevant. Recommend content groups based on category, with optional selections:

- Business introduction
- Services / experiences
- Menu / price list
- Products or collections (display only)
- Projects / portfolio
- Gallery
- Team / credentials
- Genuine customer testimonials
- Events / FAQ
- Contact and visit information

Show conditional fields only for selected content. Menu items, prices, hours, credentials and reviews must come from the user or an explicitly verified source. Missing optional information is omitted, not fabricated. The selection represents content requirements, not section design decisions.

### Step 3 — Upload photos, videos and logo

Move this step before template recommendations. Reuse the existing Supabase media system and owned media IDs. Show a category-specific shot list and upload progress. Allow user labels, hero preference and focal point edits. Optional video is never required to complete a draft.

Store or derive orientation, dimensions, media type, subject tags and suggested focal point. Gemini multimodal analysis is optional; deterministic metadata is sufficient for MVP filtering. Treat uploaded content as untrusted data, never as generation instructions.

If no images are available, offer a deliberately designed typography-first template. Do not silently show broken images or imply stock media depicts a real client's business. Allow licensed stock/demo assets only with appropriate provenance and approval.

### Step 4 — Choose a website design

Show 3–5 compatible designs when available, with actual screenshots or live previews of implemented templates, not abstract names or external inspiration images. Show desktop/mobile preview, content coverage, media requirements and concise design description.

Offer two paths:

- **Choose a design:** user explicitly selects template ID/version.
- **Recommend for me:** system chooses the highest-ranked compatible recipe and displays the choice for review.

Allow browsing additional compatible designs. Incompatible options can explain their missing requirements. If fewer than three designs fit, show the actual available count; never pretend options exist.

Recommendation must first filter hard constraints: required content coverage, media availability, supported theme, approved/published registry status. Rank remaining candidates by category affinity, primary CTA fit, photo orientations, media quality and selected content. Use deterministic tie-breaking. Gemini ranking may be added later but must not override compatibility.

### Step 5 — Brand identity

Reuse existing curated three-color palettes. Offer template-compatible themes with a default recommendation. Let the user preview colors and approved typography together. Custom brand colors are allowed only with contrast checks and safe button/text color derivation. Avoid arbitrary user-entered CSS or font names.

### Step 6 — Generate

Submit reviewed business facts, selected content, owned media IDs, template ID/version, theme and palette. Show meaningful generation states, validation failures and retry options. Preserve the draft when generation fails. Do not publish automatically.

### Preview, edit and publish

Render the actual SiteRenderer with the draft config. Provide desktop/mobile preview and an editable section list. Support text edits, individual AI copy regeneration, replacing photos, crop/focal point edits, approved colors/themes, permitted slot variants and hiding optional sections. Template switching should be previewed and confirmed, preserve original content and media, and warn about unmapped content. Do not silently lose user edits. No arbitrary element drag-and-drop or custom CSS.

Publish only after owner approval and backend validation. Keep the currently published version intact if a draft edit or publish attempt fails.

### Agency versus self-service

| | Agency mode (priority) | Self-service |
|---|---|---|
| Operator | Agency team | Business owner |
| Content / media | Collected or entered by team | Provided by owner |
| Design | Team selects or accepts recommendation | Owner selects or accepts recommendation |
| Refinement | Manual professional QA | Guided editing |
| Publish | Authorized agency operator | Authorized owner |

Use one wizard and one rendering pipeline. Do not introduce separate applications or bypass tenant authorization. Existing owner permissions remain authoritative until an explicit agency role model is designed.

## 5. Target architecture

```mermaid
flowchart TD
 B[Reviewed BusinessBrief] --> R[Template recommendation]
 M[Owned media metadata] --> R
 R --> U[User selects recipe and theme]
 U --> S[Resolve locked recipe and content slots]
 B --> G[Gemini content generation]
 S --> G
 M --> G
 G --> V[Validate AI content and media suggestions]
 S --> C[Deterministic WebsiteConfig builder]
 V --> C
 B --> C
 C --> F[FastAPI schema and ownership validation]
 F --> D[Supabase draft]
 D --> P[SiteRenderer preview]
 P --> A[Owner approval and publish]
 A --> W[Public SiteRenderer]
```

### Conceptual contracts

The examples below are proposed contracts, not exact current schema definitions. Reconcile field names, IDs and migrations with existing TypeScript and Pydantic models during Phase 10.

```ts
type BusinessBrief = {
  name: string;
  category: string;
  description: string;
  primaryGoal: 'call' | 'visit' | 'inquiry' | 'booking' | 'showcase';
  requestedContent: string[];
  facts: Record<string, unknown>; // replace with typed domain-specific fields
  mediaIds: string[];
};

type TemplateRecipe = {
  id: string;
  version: number;
  compatibleCategories: string[];
  supportedContent: string[];
  compatibleThemeIds: string[];
  slots: Array<{
    id: string;
    type: string;
    defaultVariant: string;
    allowedVariants: string[];
    optional: boolean;
    fallbackVariant?: string;
    mediaRequirements?: {
      minImages: number;
      preferredAspectRatio?: string;
      acceptsVideo?: boolean;
    };
  }>;
};
```

Use stable slot and section IDs. Define typed semantic content schemas, not unrestricted records in the final implementation. Persist template version and resolved section variants so subsequent registry updates do not unexpectedly redesign published sites.

### Registry synchronization

The snapshot reports separate frontend and backend registries. Preserve compatibility initially and add a parity test for template IDs, versions, variants, required fields and fallback behavior. Prefer a shared machine-readable manifest or generated bindings if practical, with FastAPI authoritative for validation. Do not make the frontend registry a security boundary.

### Gemini generation input

```json
{
  "business": {
    "name": "Willow Creek Winery",
    "category": "winery",
    "description": "Family-owned winery offering tastings and private events",
    "offerings": ["Wine tasting", "Private events"]
  },
  "templateId": "heritage",
  "templateVersion": 1,
  "slots": [
    {"id": "hero-01", "fields": ["headline", "description", "ctaLabel"]},
    {"id": "about-01", "fields": ["heading", "body"]}
  ],
  "availableMedia": [
    {"id": "media-001", "subject": "vineyard", "orientation": "landscape"},
    {"id": "media-002", "subject": "tasting room", "orientation": "portrait"}
  ]
}
```

### Gemini output

```json
{
  "content": {
    "hero-01": {
      "headline": "Good wine. Better company.",
      "description": "Enjoy locally produced wines and a day in the countryside.",
      "ctaLabel": "Plan your visit"
    },
    "about-01": {
      "heading": "Rooted in the countryside",
      "body": "We are a family-owned winery offering wine tastings and private events."
    }
  },
  "mediaAssignments": {
    "hero-01": ["media-001"],
    "about-01": ["media-002"]
  }
}
```

### Deterministic builder rules

1. Load the selected, versioned, approved recipe on the server.
2. Resolve optional slots and approved fallbacks based on reviewed content and owned media.
3. Build a typed request containing only allowed content fields, limits and permitted media IDs.
4. Call Gemini; reject unknown fields, slot IDs, invalid values and unauthorized media references.
5. Normalize copy without altering factual input. Directly populate verified prices, hours, contacts and CTA destinations from user data, not AI guesses.
6. Merge content into the locked section order and variants. Gemini cannot override layout, theme, permissions, URLs or ownership.
7. Run Pydantic and business-rule validation; verify unique section IDs and variant/type compatibility.
8. Save a draft transactionally. Retry bounded transient/format failures; expose actionable errors otherwise.
9. Render through the existing SiteRenderer.

Use plain text or explicitly supported safe rich-text fields; escape untrusted output and validate URL protocols. Do not allow arbitrary HTML, script, external media URLs or prompt instructions to become executable. Log generation metadata without leaking secrets or unnecessary private information.

### Illustrative assembled config

```json
{
  "theme": {"templateId": "heritage", "templateVersion": 1, "paletteId": "vineyard"},
  "sections": [
    {"id": "hero-01", "type": "hero", "variant": "fullscreen-left", "props": {"headline": "Good wine. Better company.", "description": "Enjoy locally produced wines.", "ctaLabel": "Plan your visit", "mediaId": "media-001"}},
    {"id": "about-01", "type": "about", "variant": "image-left", "props": {"heading": "Our story", "body": "We are a family-owned winery.", "mediaId": "media-002"}}
  ]
}
```

This is an abbreviated example, not a publishable full site. Required navbar/footer/contact and other slots must be assembled according to the actual recipe.

### Failure and fallback behavior

| Condition | Behavior |
|---|---|
| No video | Approved still-image variant with poster |
| No hero image | Approved text-only hero or recommend Essential |
| No team photograph | Approved text-only about |
| Too few gallery images | Approved smaller gallery or omit |
| No prices/menu data | Omit optional price/menu section or request facts |
| No genuine reviews | Omit testimonials |
| No physical address | Show service area; omit map |
| No booking system | Phone, email or verified external link |
| Invalid AI output | Bounded retry; retain draft; surface error |
| Media ID from another tenant | Reject |
| Requested content cannot fit selected recipe | Explain and recommend compatible alternative; never silently drop required content |
| Template version no longer selectable | Continue rendering saved configs; offer explicit migration |

## 6. Design library strategy

Do not begin by generating dozens of abstract layouts. Start with three complete reference websites, approve their visual composition, then extract reusable sections. Reuse current components wherever they match the approved design.

### Candidate free resources

These are sourcing candidates, not a verified list of approved dependencies. Inspect current licenses and actual source files before importing code. MIT-licensed code is generally suitable subject to its notice requirements; stock assets and fonts may have separate terms. A free component or commercial-use license does not automatically allow redistribution inside a website builder.

| Resource | URL | Use |
|---|---|---|
| HyperUI | https://www.hyperui.dev/components/marketing/ | Utility and marketing layouts |
| Mamba UI | https://github.com/Microwawe/mamba-ui | Tailwind component foundations |
| Tailblocks | https://tailblocks.cc/ | Simple layout foundations |
| Watermelon UI | https://ui.watermelon.sh/free/tailwind-blocks | Candidate React/Tailwind blocks; verify license |
| Freeframe | https://github.com/empeeryal/freeframe-templates | Candidate whole-site designs; verify license |
| Lapa Ninja | https://www.lapa.ninja/elements/ | Visual references, not source-code permission |
| SiteInspire | https://www.siteinspire.com/ | Complete site art direction |
| Land-book | https://land-book.com/ | Editorial and layout references |
| Storybook | https://storybook.js.org/ | Optional isolated component development |

Do not bulk-import libraries. Use open-source foundations for utility sections; create original signature sections from approved inspiration. Do not copy distinctive branding, proprietary photos or restricted templates. Preserve required third-party notices. Check website-generator restrictions (including Commons Clause or similar terms).

### Approval process per section

1. Find 2–3 real references and record URLs.
2. Select a genuinely distinct composition, not merely a color variation.
3. Produce desktop and mobile reference screenshots or original design mockups.
4. Document layout, typography, spacing, media crop, content bounds, responsive behavior and fallbacks.
5. Reuse or implement the React variant using existing props and design tokens.
6. Preview with realistic content from at least three suitable businesses.
7. Capture actual rendered screenshots using Playwright.
8. Manually approve and register; do not expose candidate variants to production generation.

```text
design-library/
  hero/H01-cinematic-left/
    reference-desktop.png
    reference-mobile.png
    specification.md
    source-and-license.md
    rendered-desktop.png
    rendered-mobile.png
  about/
  services/
  gallery/
  templates/
```

Screenshots are a future deliverable, not included in this roadmap. Reference images and implementation screenshots must be distinguishable.

### Target section inventory

The target is **47 total approved variants**, including existing implementations. This is a planning ceiling for the first expanded library, not a requirement to write 47 new components. The actual inventory must be established in Phase 9. Build only variants needed by the approved recipes first.

| Type | Count | Intended compositions |
|---|---:|---|
| Navbar | 3 | Standard, centered brand, transparent overlay |
| Hero | 8 | Cinematic left, immersive centered, portrait split, editorial centered, structured split, architectural editorial, typography-only, collage |
| About | 4 | Reversible split, manifesto, editorial story, founder profile |
| Services | 5 | Numbered list, photographic categories, utility grid, alternating rows, editorial directory |
| Pricing | 2 | Traditional price list, package columns |
| Gallery | 4 | Masonry, uniform grid, staggered lookbook, panoramic gallery |
| Testimonials | 2 | Featured quote, review columns |
| CTA | 3 | Typography-only, solid banner, image banner |
| Contact | 3 | Hours/map, inquiry form or external link, contact directory |
| Footer | 3 | Minimal inline, centered, multi-column |
| Menu | 2 | Traditional categorized menu, photographic menu |
| Collections | 2 | Product grid, editorial collection showcase |
| Portfolio | 2 | Project grid, alternating project showcase |
| Team | 1 | Portrait and biography grid |
| FAQ | 1 | Accessible accordion |
| Events | 1 | Chronological list |
| Credentials | 1 | Verified qualifications directory |
| **Total** | **47** | Includes existing variants |

**Counting note:** The total comprises 37 core variants and 10 additional semantic variants. Treat 47 as an approximate target, not a quota. New semantic types may reuse existing layout primitives. Do not add an independent type if the current typed schema already supports the same content cleanly.

### Example implementation spec: H01 cinematic-left

- Desktop hero: approximately 85–90svh; allow content to expand; full-bleed media with cover crop.
- Mobile: content-aware minimum height, approximately 560–640px where suitable; avoid clipping or fixed height overflow.
- Text: left aligned, vertically centered, max width 600px; headline approximately 64–96px desktop and 38–48px mobile using responsive clamp.
- One headline, one short supporting line, one primary CTA. Navbar overlay only with adequate contrast.
- Controlled overlay for legibility, explicit focal point; still image fallback for video and reduced motion.
- No badges, arbitrary gradients or decorative clutter. A functional darkening overlay is acceptable.
- Test with winery landscape, auto detailing workshop and wedding venue photography.
- Required fields: headline, description, primary CTA, approved media; no-image fallback is a separate approved variant.

### Internal development catalog

Add authenticated or development-only `/studio/sections` and `/studio/templates` routes, or use Storybook if simpler. Do not expose internal unpublished designs or tenant assets publicly.

Each entry: ID, version, type, source/license, status (candidate/testing/approved), desktop/mobile rendered screenshots, supported fields, compatible themes, media requirements, content fixture, fallback rules. Preview theme changes and viewport widths. Generate screenshots from the real renderer, not external image search results.

## 7. Whole-site template recipes

The current six category IDs are already implemented in the feature branch. Keep existing IDs, aliases and saved configs working. The following ten families are proposed design directions; exact IDs must be reconciled in the audit. Do not automatically migrate existing websites to new layouts.

| Priority | Family | Suitable businesses | Core composition |
|---:|---|---|---|
| 1 | Sunday Table | Restaurants, cafes, bakeries | Centered editorial hero, featured offerings, categorized menu, story, gallery, visit info |
| 2 | Heritage | Wineries, breweries, venues, hospitality | Immersive scenic hero, story, alternating experiences, gallery, optional events, visit CTA |
| 3 | Groundwork | Plumbers, HVAC, cleaning, repair, contractors | Structured split hero, utility services, team, projects, reviews, quote CTA |
| 4 | Atelier | Boutiques, furniture, florists, jewelry | Lifestyle hero, collections, product showcase, story, store info |
| 5 | Essential | Small businesses with little content or media | Typography-first/minimal hero, about, services, contact |
| 6 | Form & Finish | Salons, barber, spa, yoga, pet grooming | Portrait split hero, personal story, services, price list, lookbook, booking CTA |
| 7 | Fieldstone | Law, consulting, accounting, realty | Architectural editorial hero, expertise, team, optional credentials, consultation CTA |
| 8 | Canvas | Photography, interior design, architecture, craftsmanship | Project-led hero, selected work, story, services, portfolio, inquiry |
| 9 | Momentum | Gyms, sports, auto detailing, performance shops | Cinematic hero, bold service layouts, action gallery, optional packages, CTA |
| 10 | Common Ground | Nonprofits, churches, associations | Community hero, mission, programs, optional events, involvement CTA |

All recipes include suitable navbar, contact and footer. Optional content is resolved only through approved fallback rules. The original auto and fitness families may share Momentum components without deleting their legacy IDs. Heritage is distinct from Sunday Table because it emphasizes the destination/experience rather than a menu. Atelier showcases products without checkout.

### First three design vertical slices

| Template | Exact initial recipe (subject to reference approval) | Media pack |
|---|---|---|
| Sunday Table | Centered navbar → editorial centered hero → image-category offerings → categorized menu → classic about split → masonry gallery → hours/map → centered footer | 6–8 photos: exterior, interior, signature dish, drink, preparation, team; video optional |
| Heritage | Overlay navbar → cinematic-left hero → editorial story → alternating experiences → panoramic/asymmetric gallery → optional events → image CTA → hours/map → multi-column footer | 6–8 photos: landscape, building, tasting room, products, experience, team; optional 8–12s video |
| Groundwork | Action navbar → structured split hero → utility service grid → team/about → project gallery → real reviews → solid CTA → contact/service area → multi-column footer | 4–6 photos: technician at work, team, vehicle, completed jobs, tools; no video required |

Use realistic sample businesses and user-approved photography. The first three must be complete and coherent before expanding the rest. Build the sections necessary for each vertical slice, not every possible variant upfront.

### Theme compatibility (proposed)

| Family | Approved candidates to test |
|---|---|
| Essential | Minimal, Modern, Professional |
| Sunday Table | Editorial, Minimal, Luxury, Modern |
| Heritage | Editorial, Luxury, Minimal |
| Groundwork | Professional, Modern, Bold, Minimal |
| Atelier | Luxury, Editorial, Minimal, Modern |
| Form & Finish | Luxury, Editorial, Minimal, Modern, Bold |
| Fieldstone | Professional, Minimal, Editorial, Luxury, Modern |
| Canvas | Editorial, Minimal, Luxury, Modern |
| Momentum | Bold, Modern, Luxury |
| Common Ground | Modern, Minimal, Editorial, Professional |

Only expose tested combinations. Reuse existing palettes; do not generate 60 combinations merely because they are mathematically possible.

### Shared visual rules

- One primary H1 and one dominant visual/CTA in the first viewport.
- Maximum two font families; approved pairings and readable hierarchy.
- Body text typically 16–18px; readable line lengths; desktop content max width around 1280px.
- Consistent section spacing, roughly 80–120px desktop and 48–64px mobile, adjusted per recipe.
- Avoid generic SaaS cards everywhere, glassmorphism, fake badges, invented statistics and unnecessary motion.
- Photography drives the visual identity; use coherent lighting, framing and color treatment.
- WCAG AA contrast, accessible focus and navigation, reduced-motion support, semantic headings and meaningful image alt text.
- Use actual business facts; no cliché marketing or invented reviews, certifications, guarantees and years of experience.

## 8. Implementation phases from current state

### Phase 9 — Stabilize current feature branch and audit

**Goal:** Preserve existing work and establish a reliable baseline.

- Inspect git status/diff, current branch, existing tests and PR history. Preserve uncommitted work; do not reset, clean, force push or merge without approval.
- Inventory every existing section variant, props, media behavior, template recipe and legacy alias.
- Capture current desktop/mobile screenshots of all six category templates.
- Identify reuse candidates, redundant layouts, visual defects and missing semantic content types.
- Compare frontend/backend registries and validation behavior.
- Trace media upload → preview → publish; investigate signed/public URL differences and local/hosted environment configuration without exposing secrets.
- Run frontend lint/typecheck/tests/build and backend pytest; report actual outcomes.
- Recommend focused commits and safe PR/merge strategy.

**Deliverables:** `docs/current-component-inventory.md`, `docs/template-system-audit.md`, screenshot inventory, test results and migration risks.

**Exit gate:** Baseline recorded, existing work preserved, failures identified, reuse plan approved. No bulk component implementation yet.

### Phase 10 — Finalize user flow and contracts

**Goal:** Resolve product behavior and technical boundaries before component expansion.

- Approve six-step wizard and agency-first workflow.
- Define typed business brief, semantic content, media metadata, recommendation, template recipe and AI content contracts.
- Define required/optional slot behavior, compatibility, versioning and template-switch preservation rules.
- Decide how registries stay synchronized; design migration/backward compatibility tests.
- Update `PRD.md`, `AGENTS.md` and `docs/architecture.md` consistently.

**Deliverables:** `docs/owner-user-flow.md`, `docs/template-generation-contract.md`, `docs/design-library-plan.md`, `docs/implementation-roadmap.md`.

**Exit gate:** User/AI/backend/renderer responsibilities approved; no unresolved design authority; existing schemas reconciled. Do not begin production component expansion before approval.

### Phase 11 — Source and approve the design reference library

**Goal:** Eliminate visual ambiguity.

- Source original references and candidate open-source components for Sunday Table, Heritage and Groundwork.
- Verify licenses and dependencies; record provenance and asset permissions.
- Obtain desktop/mobile reference designs and approved media packs.
- Map each section to retain, improve, adapt or build; prioritize actual client needs.
- Write concrete implementation specs and acceptance criteria.

**Deliverables:** Design-library folders, source/license matrix, three approved full-page design references and section specs.

**Exit gate:** Human approval of three designs; no placeholders in reference compositions. Screenshots must be real reference captures or clearly labeled mockups.

### Phase 12 — Implement and polish reusable sections

**Goal:** Produce approved components that render reliably with real content.

- Build internal preview catalog and shared tokens where missing.
- Batch A: navbar + hero (11 target variants total).
- Batch B: about + services + gallery (13).
- Batch C: CTA + contact + footer (9).
- Batch D: pricing + testimonials (4).
- Batch E: additional semantic content (10), only when needed by recipes.
- Start with subsets required by first three templates, assemble early, and iterate on full-page coherence.
- Add typed props, variants, registry validation, accessible responsive behavior and automated tests.
- Capture actual desktop/mobile screenshots; manually review.

**Exit gate:** Each exposed variant is approved, valid and tested with varied business data; current published configs continue rendering.

### Phase 13 — Assemble complete template families

**Goal:** Create beautiful sites without needing AI.

- Build the first three complete demo configs and review on desktop/mobile.
- Register versioned recipes and media/content requirements.
- Expand to Atelier, Essential, Form & Finish, Fieldstone, Canvas, Momentum and Common Ground incrementally, based on demand.
- Reconcile existing six category IDs and legacy aliases; do not break saved websites.
- Create approved screenshots/live previews for wizard recommendations.

**Exit gate:** Each exposed recipe works with at least one complete demo and is visually tested with varied inputs. Essential handles limited-media businesses.

### Phase 14 — Constrain AI generation

**Goal:** Stable design, adaptive content.

- Implement reviewed fact extraction and deterministic recommendation rules.
- Add optional media classification and validated assignment.
- Change Gemini generation to content-slot output; keep existing client, normalization and bounded retry infrastructure.
- Assemble WebsiteConfig on backend from the selected recipe; reject unauthorized structural changes.
- Add section-level copy regeneration without losing manually edited fields.
- Test prompt injection, unknown fields, invalid media IDs, failure recovery and unchanged layout across repeated generations.

**Exit gate:** Repeated generation retains approved structure; generated facts are traceable to provided input; invalid output cannot publish.

### Phase 15 — Integrate wizard and editor

**Goal:** Implement the finalized creation experience.

- Reorder media before template recommendations; retain existing owner authentication and routes.
- Add conditional content fields, reviewed extraction, actual template previews and recommendation option.
- Add palette/theme preview, draft save/retry, responsive preview, content edits and template-switch preview.
- Implement explicit publish approval, error states and preservation of user edits.

**Exit gate:** A nontechnical owner can complete creation without knowing design terminology. Agency operator can refine and approve before delivery.

### Phase 16 — Visual QA, regression and end-to-end testing

**Goal:** Ensure generated sites are commercially presentable.

- Test widths around 375, 768, 1024 and 1440px; also test long content and narrow screens.
- Use representative fixtures with short/long names, sparse content, missing reviews, portrait/landscape media and no media.
- Test all exposed template/theme combinations, not all theoretical combinations.
- Verify navigation anchors, CTA links, phone/email, hours, map and optional sections.
- Verify ownership, RLS, media authorization, draft versus published isolation and registry parity.
- Compare preview and public site media and layout; use Playwright screenshots and reviewed visual baselines.
- Use existing Gemini visual QA foundations as advisory checks only. Do not allow automated visual review to silently redesign a locked recipe or mutate published pages.
- Run lint, typecheck, tests, production build, pytest and CI/docs validation.

**Exit gate:** Required checks pass; manual visual approval; no unresolved critical regressions or broken media.

### Phase 17 — Production and publishing

**Goal:** Stable hosted informational websites.

- Finalize FastAPI production hosting and environment configuration; verify CORS and secret handling.
- Ensure correct Supabase media URL resolution and access policy across preview/public contexts.
- Optimize media delivery (responsive dimensions, compression, poster, lazy loading below fold); measure before changing image infrastructure.
- Keep public pages independent of Gemini. Consider caching/pre-rendering on publish with correct tenant/cache isolation and invalidation; preserve existing public routes until proven safe.
- Add SEO metadata, canonical URLs where appropriate, accessible links and operational monitoring.
- Test publication failure recovery and preserve the prior published config. Plan richer history/rollback separately if not implemented.
- Wildcard subdomains and commercial custom domains are subsequent milestones; verify hosting requirements before implementing.

**Exit gate:** Production login → create → upload → generate → preview → publish works; public sites show correct content/media and do not expose drafts or other tenants' data.

## 9. Informational website functionality boundaries

| Feature | Dedicated customer backend needed? |
|---|---|
| Services, menus, products, pricing, portfolio, gallery, hours | No |
| Click-to-call, email, social links, map embed | No |
| Static events and FAQ | No |
| External booking, ordering or donation links | No |
| Contact form submission | Managed form service or shared authorized endpoint required |
| Custom checkout, accounts, scheduling | Separate scoped feature; not MVP |

The management platform still requires its existing backend for generation, authentication, editing and publishing. Public pages need not call Gemini or query the management API per visitor if a safe cached/published representation is implemented. Do not claim static publishing already exists; the snapshot reports database-backed public reads.

## 10. Testing and acceptance checklist

### Design

- [ ] All exposed variants have approved desktop/mobile reference and rendered screenshots.
- [ ] Each template is distinguishable by composition, not merely palette.
- [ ] First viewport has clear hierarchy, one primary CTA and appropriate imagery.
- [ ] No broken media, awkward crop, horizontal overflow or unnecessary motion.
- [ ] Realistic local business copy; verified facts only.
- [ ] Missing content and media produce approved fallbacks, not empty placeholders.

### Architecture and safety

- [ ] AI cannot set arbitrary type/variant, layout, executable code or unauthorized URL.
- [ ] Backend owns recipe assembly, validation, auth and publish decisions.
- [ ] Every media ID is validated for ownership and allowed usage.
- [ ] Stable section IDs and template versions preserve old sites.
- [ ] Template changes preserve user content; unmapped fields are reported.
- [ ] Frontend/backend registry parity tests pass.
- [ ] No secrets exposed to client or logs; untrusted text is escaped.

### User flow and deployment

- [ ] User can choose a design or explicitly delegate recommendation.
- [ ] Recommendation considers content and media constraints.
- [ ] Generation failure preserves draft and allows retry.
- [ ] Preview matches published output and media.
- [ ] Publish is explicit and authorized; failed publish leaves prior version intact.
- [ ] Frontend lint, typecheck, tests and build pass; backend pytest passes.
- [ ] CI and documentation checks pass.
- [ ] Production smoke test succeeds.

## 11. Immediate instructions for Cursor

**Execute Phases 9 and 10 only first.** Treat this document as the proposed roadmap, not permission to implement all phases at once.

1. Read `AGENTS.md`, `PRD.md`, architecture docs and this roadmap. Identify conflicting requirements and propose resolution.
2. Inspect the actual working tree, existing component catalog, registry, schemas, Gemini pipeline, media handling, owner wizard and renderer.
3. Preserve uncommitted work. Do not perform destructive git operations, deploy or merge without authorization.
4. Produce the Phase 9 inventory, screenshots where the local environment permits, test results, reuse matrix and risks. Report any blocked commands or missing environment configuration; never claim tests passed if not run.
5. Produce the Phase 10 contracts and documentation, explicitly distinguishing existing behavior from proposed changes.
6. Recommend the smallest implementation slice for the first three templates, with affected file paths, dependencies and acceptance tests.
7. Stop for review before production component expansion or schema migrations.

### Suggested implementation priority after approval

First stabilize the current branch; then approve the user flow and contracts; then source three actual full-page designs. Implement only their required sections, assemble the complete pages and validate the design before expanding the library. Do not wait until 47 variants are built to inspect a full website.

## 12. Assumptions and limitations

- This roadmap is based on the user-provided November 29, 2026 project snapshot and subsequent product discussion, not a direct source-code audit or running application inspection.
- The six existing category recipes and visual QA modules are reported as working-tree changes; their production readiness is not established.
- Proposed template names, fields, routes, variants and theme compatibility are design recommendations that must be reconciled with actual code.
- The section count is a planning target; quality and real business coverage matter more than reaching a quota.
- External resources are candidates; their current licenses, assets and suitability must be verified before use.
- No new screenshots, reference assets, repository changes, tests or deployments are delivered by this document.
- The roadmap intentionally prioritizes informational sites and agency-assisted delivery; expanded commerce, custom domains and multi-page features remain separately scoped.

**End state:** One controlled rendering engine, a curated and tested section library, versioned whole-site recipes, user-approved design selection, constrained AI content generation and reliable informational website publishing.
