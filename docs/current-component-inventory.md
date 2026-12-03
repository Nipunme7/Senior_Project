# Current component inventory (Phase 9)

**Branch:** `feature/lmtlss-template-system`  
**Date:** November 29, 2026  
**Method:** Direct read of `frontend/lib/types/website-config.ts` and `backend/component_catalog/catalog.py`.

## Renderer binding

All section types bind through `frontend/renderer/componentMap.ts`:

| Type ID | React component |
|---------|-----------------|
| `navbar` | `NavbarSection` |
| `hero` | `HeroSection` |
| `about` | `AboutSection` |
| `services` | `ServicesSection` |
| `pricing` | `PricingSection` |
| `gallery` | `GallerySection` |
| `testimonials` | `TestimonialsSection` |
| `cta` | `CTASection` |
| `contact` | `ContactSection` |
| `footer` | `FooterSection` |

Unknown types are skipped by `SiteRenderer` (safe fail).

## Variant inventory (48 total)

Frontend and backend catalogs currently match 1:1.

| Type | Count | Variant IDs |
|------|------:|-------------|
| navbar | 4 | `minimal-center`, `split-logo`, `floating-pill`, `transparent-overlay` |
| hero | 10 | `centered`, `split-left`, `split-right`, `fullscreen-image`, `video-background`, `editorial-oversized`, `editorial-offset`, `luxury-centered`, `photo-triptych`, `typographic-only` |
| about | 6 | `text-only`, `image-left`, `image-right`, `editorial-story`, `founder-portrait`, `manifesto` |
| services | 7 | `cards`, `list`, `icon-grid`, `bento`, `photo-cards`, `numbered-list`, `alternating-rows` |
| pricing | 2 | `cards`, `simple-list` |
| gallery | 7 | `grid`, `masonry`, `featured`, `editorial-tiles`, `asymmetric-grid`, `lookbook`, `hover-captions` |
| testimonials | 2 | `cards`, `featured-quote` |
| cta | 3 | `simple`, `banner`, `image-background` |
| contact | 3 | `simple`, `split`, `map-right` |
| footer | 4 | `basic`, `mega-columns`, `editorial-wordmark`, `minimal-inline` |
| **Total** | **48** | |

Roadmap planning target was ~47 including future semantic types (menu, portfolio, team, FAQ…). **Core layout variants already exceed that count.** New semantic types should only be added when a recipe truly needs them.

## Media behavior (by section)

| Type | Uses `mediaIds` | Notes |
|------|-----------------|-------|
| hero | Yes | Image and/or video; `video-background` prefers video |
| about | Yes | Split / portrait layouts |
| services | Yes | Especially `photo-cards` / alternating |
| gallery | Yes | Multi-image |
| cta | Yes | `image-background` |
| navbar / pricing / testimonials / contact / footer | Rarely | Logo/social text-first |

Resolution: Supabase Storage public URL or signed URL (`frontend/lib/media/resolve-rows.ts`). Empty media → placeholders / omit gallery — not stock photos.

## Site template recipes (working tree)

| Recipe ID | Style default | Hero default | Prefer video? |
|-----------|---------------|--------------|---------------|
| `auto-detail` | luxury | `luxury-centered` | yes |
| `cafe-hospitality` | minimal | `fullscreen-image` | yes |
| `beauty-care` | luxury | `editorial-offset` | yes |
| `home-trades` | modern | `split-right` | yes |
| `fitness-wellness` | modern | `fullscreen-image` | yes |
| `professional-services` | professional | `split-left` | yes |

Legacy aliases: `noir-cinematic`→`auto-detail`, `atelier-editorial`→`beauty-care`, `quiet-minimal`→`cafe-hospitality`, `clear-professional`→`professional-services`.

## Reuse matrix vs roadmap first three

| Roadmap family | Closest existing recipe | Reuse | Build / polish |
|---------------|-------------------------|-------|----------------|
| Sunday Table | `cafe-hospitality` | High | Menu semantic type later; tighten editorial hero |
| Heritage | (none exact) | Medium | New recipe or extend cafe/beauty; cinematic-left hero polish |
| Groundwork | `home-trades` | High | Team/credentials optional later |
| Essential | (gap) | — | **Add** typography-first limited-media recipe |
| Form & Finish | `beauty-care` | High | Alias / rename later |
| Fieldstone | `professional-services` | High | Alias later |
| Momentum | `auto-detail` + `fitness-wellness` | High | Shared cinematic language |
| Atelier / Canvas / Common Ground | Partial | Low–Med | Later demand |

## Visual defects / risks (observed in code & prior QA)

- `editorial-wordmark` footer demoted in favor of `minimal-inline` (oversized branding risk).
- Retired hero IDs (`photo-frame`, `bento-showcase`, `dashboard-preview`) alias to `luxury-centered`.
- Local vs hosted media depends on Supabase env + uploads, not demo JPGs.
- Motion connectors + video ken-burns can feel “AI” if media is weak — photography still dominates quality.
- No Playwright screenshot inventory yet (blocked without approved media packs).

## Not in catalog yet (roadmap semantic types)

`menu`, `collections`, `portfolio`, `team`, `faq`, `events`, `credentials` — defer until a recipe requires them; prefer reusing `services` / `pricing` / `about` / `gallery` props first.
