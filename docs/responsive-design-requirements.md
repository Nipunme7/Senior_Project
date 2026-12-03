# Responsive Design Requirements

Every section component, variant, and site template in the SiteCraft component catalog must satisfy these platform-wide responsive requirements. Responsiveness is owned by the shared React component library (`frontend/components/site-sections/`) and shared styling (`frontend/app/globals.css`, `frontend/lib/fonts/site-fonts.ts`) — never by AI-generated CSS or per-business overrides.

## 1. Breakpoint & Viewport Architecture

- **Mobile (`< 768px`, below Tailwind `md`)**: fluid mobile-first layout across `320px`, `375px`, `390px`, and `430px` viewports.
- **Tablet & Desktop (`>= 768px`)**: proportional 1440px composition managed by `SiteCompositionLock` so tablet, laptop, desktop, and ultrawide screens preserve the owner's visual composition. Exact `1440px` renders fluid with zero transform.
- **Preview ↔ Published Parity**: all owner preview surfaces (`SectionStudio`, `/owner/create`, `/owner/sites/[slug]/preview`) render via `DeviceSitePreview` inside an isolated `/owner/preview-frame` iframe sized to the logical viewport (`390×844` mobile, `768×1024` tablet, `1280×800` laptop, `1440×900` desktop) using `SiteRenderer` with `chrome="live"`.

## 2. Buttons & Interactive Controls

- Use shared button tokens from `frontend/components/site-sections/mit-ui.tsx` (`mitBtnPrimary`, `mitBtnSecondary`, `heroButtonClass`, `ctaRowClasses`, `ctaAlignClass`).
- Standalone buttons must **not** stretch to `w-full` on mobile by default; use explicit `flex w-full` only when a narrow card or form genuinely requires a full-width action (`PricingSection`, `ContactSection` form submit).
- Use `flex-wrap` with template-driven alignment (`justify-start`, `justify-center`, `justify-end`) so button pairs sit side-by-side when space permits and wrap cleanly without overlapping on `320px` screens or with long labels.
- Every interactive control (buttons, nav links, hamburger toggle, inputs) must meet a minimum `44px` (`min-h-11`) touch target height on mobile.

## 3. Navigation

- Use `navBrandFontSize(brandScale)` so business names scale smoothly between mobile and desktop while staying visually subordinate to the hero `<h1>` on phones.
- Do not apply single-line `truncate` to mobile brand text; allow natural wrapping (`break-words text-balance line-clamp-2`) with `min-w-0 flex-1` beside the `44×44` hamburger toggle.
- Keep desktop links and the top-bar solid CTA `md+` only; expose links and CTA inside the mobile navigation panel below `md`.
- Overlay navbars (`transparent-overlay`, `floating-pill`) measure their live height via `ResizeObserver` so the hero always starts flush at `y = 0`.

## 4. Typography, Media, and Spacing

- Use the fluid container-query helpers in `frontend/lib/fonts/site-fonts.ts` (`overlayHeadingFontSize`, `overlaySubheadingFontSize`, `sectionHeadingFontSize`, `sectionSubheadingFontSize`, `navBrandFontSize`).
- Headings must use `text-balance break-words` (never `overflow-wrap: anywhere` that splits normal words mid-word).
- Overlay media bands (`MediaBand` for Hero, fullscreen About, and photo-only Services) use CSS Grid flow stacking below `md` so overlaid text expands the band naturally without clipping or overflowing sibling sections, while preserving exact `overlayCopyStyle` placement on `md+`.
- Use `mitSectionPad` (`px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20`) for consistent mobile-first section rhythm without excessive vertical whitespace.
- Add `min-w-0` to grid/flex children containing text or media, and `shrink-0` to decorative icons. Never use `overflow-hidden` on a section shell to conceal broken layout overflow.

## 4b. Phone-only photos and style (`mobileMediaIds`, `mobileProps`)

Phone is below 768px. Tablet, laptop and desktop are the same layout (≥768px) and must never be affected by phone edits.

- **Photos:** `mobileMediaIds` is the phone-only photo list; `mediaIds` is shared. Phone-only photos render only below `md` (explicit `md:` display classes, see `ResponsiveSectionImage` / `MediaBand`).
- **Style and position:** `mobileProps` is a flat scalar override layer for style keys (position offsets, alignment, sizes, fonts, colours, image fit/position, veil, insets, navbar sizing). The allowed keys are `PHONE_OVERRIDABLE_PROP_KEYS` in `frontend/lib/sites/mobile-overrides.ts`, mirrored by `PHONE_OVERRIDABLE_PROP_KEYS` in `backend/schemas/website_config.py`. Keep both lists identical.
- **Copy position works on every device.** All hero/About/Services/section copy goes through `CopyPlacement` (`components/site-sections/CopyPlacement.tsx`). At ≥768px it is absolutely placed by Left↔Right / Up↔Down. On phone it stays in flow (no clipping) but Up↔Down still positions it inside the photo band via `--site-copy-y` flex spacers, and Left↔Right sets alignment. Never add CSS that discards `textOffsetX/Y` on phone. Guarded by `tests/visual/copy-position.spec.ts`.
- **Wording never differs per device.** Content keys (headings text, body, items, links) always live in `props`.
- **Renderer:** `SiteRenderer` merges `mobileProps` into `props` only when `matchMedia("(max-width: 767px)")` matches (`usePhoneViewport`). Server render uses desktop values and swaps after hydration on phones.
- **Editor:** all writes go through `applyPropsPatch(section, patch, device)`. In Phone view, style keys go to `mobileProps`; in every other view, to `props` and `mobileProps` is untouched. "Reset phone layout to match desktop" clears `mobileProps`.
- **Tests:** `frontend/tests/mobile-overrides.test.tsx` (helpers, renderer, editor routing) and Playwright check 8 in `responsive-catalog.spec.ts` (phone gets the override at 320–430px, 768–1920px keep shared props).

## 5. Required Automated Verification

Before adding or modifying any catalog section or template:

1. Add or update unit tests in `frontend/tests/` (Vitest + Testing Library).
2. Add or update fixture coverage in `frontend/tests/visual/responsive-fixtures.ts`.
3. Run the Playwright responsive & parity suite (`npm run test:visual` in `frontend/`), verifying zero horizontal overflow, zero clipping/overlap, proper button sizing/alignment, touch targets, typography hierarchy, and preview/published parity across:
   `320px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1440px`, and `1920px`.
