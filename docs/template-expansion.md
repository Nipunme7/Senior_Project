# Premium Website Template Expansion — Cursor Implementation Brief

**Proposal:** 21 section families, **184 section layout IDs** (25 preserved + 159 proposed), **24 complete site blueprints**.

Visual reference gallery (open in a browser): [template-gallery.html](template-gallery.html)

> Design references and architecture recommendations only. **Not implemented JSX.** Do NOT simply replace your live `VARIANTS_BY_TYPE` or TypeScript unions. That would let AI generate unknown variants that render incorrectly.

## Goal

Build a premium template library for a controlled AI website generator (Next.js, React, TypeScript, Tailwind CSS, FastAPI/Pydantic, WebsiteConfig JSON). Prioritize **luxury, professional, minimal, modern**, while retaining playful and ai-choose behavior. Produce distinct visual compositions, not cosmetic card recolors.

## Current state observed in user export

- 9 section types: hero, about, services, pricing, gallery, testimonials, cta, contact, footer.
- Exactly 25 variants: preserve all existing variant names and ensure old saved WebsiteConfigs still render.
- Backend `backend/component_catalog/catalog.py` and frontend `frontend/lib/types/website-config.ts` both define allowed variants; keep in sync.
- `SiteRenderer` chooses components via `componentMap` using approved IDs. AI must NEVER output arbitrary JSX/HTML/CSS.
- Theme mapping: primaryColor=background, secondaryColor=text, accentColor=highlights.
- Current sections frequently hardcode pale body text `#cfc9bb`, `bg-white/5`, `border-white/10` and image overlays. These can fail on light palettes; replace with semantic theme tokens and contrast-aware styles.
- Current HeroProps, GalleryProps, service items, and other shapes lack sufficient structured content for rich layouts. Expand props in a backward-compatible way with optional fields and validated per-variant requirements.
- Existing contact form uses `mailto:` and is not an actual submitted lead form. Do not present mailto as a reliable contact submission; use email linking or an approved server endpoint.

## Required implementation approach

1. Build a `TemplateRegistry` with metadata: section type, stable variant ID, preview thumbnail, supported styles, required props/media, fallback variant, complexity, mobile rules, version.
2. Keep **implementedVariants** separate from **proposedVariants**. Only implemented entries become available to site-generation prompts and backend validators.
3. Preserve 25 existing IDs forever; new types/variants must have explicit renderer branches. Reuse shared base components (SectionShell, SectionHeading, SmartImage, CTAButton, MediaGallery, etc.) to avoid repeating CSS and reduce maintenance.
4. Add typed props for new families (Navbar, Features, FAQ, Stats, Team, Process, Logos, Portfolio, Blog, Menu, Booking, Locations) with structured data and reasonable max lengths. Support optional `mediaIds`, but never invent media IDs.
5. Define layout-specific min/max media constraints and content limits. If missing, use quality fallbacks instead of broken images, empty tiles, or AI hallucinated pricing/testimonials/results.
6. Update frontend TypeScript union types, Python/Pydantic backend validator, catalog endpoint, example prompts, previews, saved configs and tests together.
7. For each implemented variant: mobile, tablet, desktop; keyboard/focus; semantic landmarks; reduce-motion support; contrast; alt text; loading strategy; no sideways scrolling; captions and empty states.
8. Add visible preview images (or local generated preview thumbnails) and label every layout in owner wizard; user chooses a full website preset OR individual section variants.
9. Add industry-aware and asset-aware variant recommendation. Rank variants by supplied images, number of services, available pricing, booking link, copy density, and style. Never select a photo-first layout with no images.
10. Do not scrape, copy, or redistribute proprietary template code/designs from inspiration libraries. Implement original designs inspired by common layout conventions and check licenses before including any third-party block.

## Design quality bar

- Avoid making every page a sea of identical cards; distinct compositions, typography sizes, image crops, section density, separators, and visual rhythm.
- Luxury: editorial restraint, purposeful whitespace, dramatic images, refined type. Avoid gaudy gold outlines everywhere.
- Minimal: typography-led, strong grid, unobtrusive micro-details, light or dark contrast.
- Professional: clear information hierarchy, useful proof/credentials, visible actions, easy-to-scan content.
- Modern: bento, product visuals, asymmetry, subtle gradients and motion that conveys meaning.
- Derive section surfaces, panel colors and button contrast from the 3 theme colors rather than hardcoded dark-mode defaults.
- Keep layout and color selection independent. Each variant must work with several color schemes.

## Existing + proposed variants (with implementation intent)

### Hero — 23 layouts

- `centered` **(existing)** — Existing — centered headline, supporting copy and action.
- `split-left` **(existing)** — Existing — image on left and content on right.
- `split-right` **(existing)** — Existing — content on left and image on right.
- `fullscreen-image` **(existing)** — Existing — immersive cover photo with overlay copy.
- `video-background` **(existing)** — Existing — cinematic video cover with fallback image.
- `editorial-oversized` — Oversized multi-line display typography; tiny eyebrow, narrow supporting copy, lots of negative space.
- `editorial-offset` — Asymmetric type on upper left and portrait photo displaced lower right.
- `photo-frame` — Large photography framed by thick outer gutters, with text in an overlapping bottom panel.
- `image-mosaic` — Headline above an intentionally uneven 3–5 image composition with one clear focal picture.
- `bento-showcase` — One large message card with two unequal photo or content tiles and a narrow proof strip.
- `floating-cards` — Split hero with restrained floating secondary image cards and badges around a primary visual.
- `split-overlap` — Asymmetric 40/60 columns; image crosses the dividing line into the text area.
- `luxury-centered` — Small uppercase eyebrow, refined large serif title, single restrained button and rich wide image.
- `typographic-only` — No photography; expressive type scale, vertical rhythm, subtle rules and dual navigation links.
- `horizontal-reveal` — Full-width landscape image cropped by a wide type band and short bottom content row.
- `product-spotlight` — Product photo or mockup dominates one side; proof, price or benefit statements beside it.
- `dashboard-preview` — SaaS-style product screenshot centered beneath headline, floating inside a framed shell.
- `photo-triptych` — Three differently proportioned photos arranged beside centered or left-aligned statement.
- `portrait-aside` — Tall portrait on one side, oversized two-line copy and arrow CTA on the other.
- `stacked-type` — Bold wordmark-like stacked headline with small offset text and inset media.
- `minimal-border` — Ultra-quiet typography, thin rules and compact CTA within a centered column.
- `carousel-stories` — Featured cover image or card rotating through editorial campaigns with keyboard controls.
- `atmospheric-gradient` — Soft tinted gradient or textured background behind concise type and small mockup.

### About — 12 layouts

- `text-only` **(existing)** — Existing — centered story copy.
- `image-left` **(existing)** — Existing — image left, explanation right.
- `image-right` **(existing)** — Existing — explanation left, image right.
- `editorial-story` — Narrow introduction with oversized pull quote and generous line spacing.
- `founder-portrait` — Founder portrait with caption, signature treatment and story paragraph.
- `overlapping-images` — Two offset photography frames alongside origin story.
- `timeline-story` — Brand milestones plotted on a vertical timeline with alternating anecdotes.
- `manifesto` — Statement-led brand manifesto with 3–5 principles set as large editorial lines.
- `stats-split` — Short brand story opposite a three-stat proof panel.
- `image-collage` — One dominant image with two supporting photos and a concise story column.
- `sticky-scroll` — Sticky visual paired with sequential scrolling story chapters.
- `values-grid` — Core values in asymmetric numbered blocks below a short introduction.

### Services — 14 layouts

- `cards` **(existing)** — Existing — equal width bordered service cards.
- `list` **(existing)** — Existing — vertically stacked service list.
- `icon-grid` **(existing)** — Existing — simple icon-like grid.
- `bento` — Vary card sizes in a four- or six-tile bento composition.
- `staggered-grid` — Offset alternating service cards and image blocks; readable mobile stacking.
- `photo-cards` — Large edge-to-edge service photography with labels anchored over the images.
- `alternating-rows` — Alternating left/right image-and-copy rows for each service.
- `numbered-list` — Oversized service index numbers with thin-rule divisions and concise descriptions.
- `editorial-table` — Minimal ruled table with service name, introduction, and starting price.
- `accordion` — Single-open accordion with detailed service copy and optional image.
- `carousel` — Horizontally scrolling image-led service cards with accessible arrow controls.
- `split-feature` — Prominent hero service beside smaller secondary service offerings.
- `icon-strips` — Three horizontal benefit rows with real icons, text and supporting details.
- `spotlight-tiles` — Service grid with one emphasized feature tile and several quiet text tiles.

### Pricing — 10 layouts

- `cards` **(existing)** — Existing — equally sized pricing cards.
- `simple-list` **(existing)** — Existing — stacked services and prices.
- `featured-plan` — One strong recommended tier between quieter supporting plan cards.
- `comparison-table` — Detailed row-by-row feature comparison with mobile accordion fallback.
- `editorial-menu` — Elegant two-column menu with dot leaders or fine rules and concise descriptions.
- `tiered-rows` — Three understated full-width package rows separated by borders.
- `toggle-plans` — Monthly/annual billing toggle with valid price data for each cadence.
- `image-packages` — Experience or service package cards with photographs and itemized inclusions.
- `minimalist-columns` — Lightweight columns with large prices and no heavy card borders.
- `price-accordion` — Expandable item groups with service names and prices.

### Gallery — 13 layouts

- `grid` **(existing)** — Existing — symmetric image grid.
- `masonry` **(existing)** — Existing — variable-height masonry columns.
- `featured` **(existing)** — Existing — featured large image surrounded by smaller images.
- `editorial-tiles` — Magazine-like asymmetric image placements with caption gutters.
- `asymmetric-grid` — Unequal wide/tall photo cells with controlled responsive ordering.
- `fullbleed-slider` — Full-width gallery slider with clear position, captions and keyboard controls.
- `horizontal-strip` — Wide horizontal filmstrip with partial next-image preview.
- `carousel` — Smaller editorial cards in a navigable swipeable carousel.
- `lightbox-grid` — Uniform grid where clicking opens an accessible full-screen lightbox.
- `polaroid-collage` — Layered print-like photo composition with controlled rotation and captions.
- `before-after` — Paired before-and-after projects or an accessible comparison slider.
- `lookbook` — Full-page fashion/editorial photo sequence alternating portraits and landscapes.
- `hover-captions` — Photography grid with subtle descriptive overlay or persistent mobile captions.

### Testimonials — 10 layouts

- `cards` **(existing)** — Existing — three-card testimonial grid.
- `featured-quote` **(existing)** — Existing — large hero quote with smaller secondary reviews.
- `editorial-wall` — Varied sizes of typographic review excerpts in an asymmetric grid.
- `quote-carousel` — Single elegant quote at a time with named navigation.
- `photo-portraits` — Portrait or customer logo beside each quotation.
- `marquee` — Subtle slow-moving proof strip that pauses on hover and respects reduced motion.
- `rating-strip` — Compact rating summary with 2–3 specific, attributed quotes.
- `case-study` — One evidence-rich customer story, result figure and attribution.
- `dark-feature` — Large high-contrast quotation on an inset dark/light panel.
- `video-reviews` — Accessible testimonial video tiles with play controls and transcripts.

### Cta — 10 layouts

- `simple` **(existing)** — Existing — centered invitation and action.
- `banner` **(existing)** — Existing — bordered horizontal callout.
- `image-background` **(existing)** — Existing — wide image behind headline and action.
- `split-image` — Image on one side, focused final invitation on the other.
- `editorial-giant` — Oversized full-width question or invitation with tiny arrow link.
- `minimal-inline` — One-line heading, explanation and CTA separated by subtle rules.
- `floating-card` — Light colored invitation card overlapping a large background photograph.
- `gradient-panel` — Restrained two-tone/tinted gradient slab with short text and dual actions.
- `fullbleed-type` — Single large typography statement with an arrow button at the edge.
- `booking-prompt` — Conversion-focused availability/booking entry point without fake calendar state.

### Contact — 10 layouts

- `simple` **(existing)** — Existing — centered business contact details.
- `split` **(existing)** — Existing — details and mailto-driven message fields.
- `map-right` **(existing)** — Existing — contact details with map to the right.
- `editorial-address` — Large expressive address lines with smaller phone, hours and social links.
- `dark-panel` — Contrast-panel contact block with form and details.
- `contact-cards` — Equal-size cards for visit, call, email and hours.
- `booking-form` — Contact plus appointment-request form with validated backend submission.
- `map-fullbleed` — Wide map beneath an information strip; lazy loaded.
- `sticky-form` — Sticky inquiry form alongside scrolling contact and service details.
- `location-cards` — Multiple location addresses, opening hours and links in distinct cards.

### Footer — 8 layouts

- `basic` **(existing)** — Existing — tagline and copyright.
- `mega-columns` — Multi-column sitemap, services, contact and legal links.
- `editorial-wordmark` — Oversized brand wordmark filling the footer with compact utility links below.
- `minimal-inline` — Single restrained row with brand, copyright, socials and legal links.
- `dark-luxury` — High contrast footer with wide rule, brand statement and structured address.
- `split-contact` — Large closing contact message paired with details and links.
- `newsletter-rich` — Newsletter signup plus editorial links and social channels.
- `sitemap-grid` — Bordered link groups, office hours and contact block.

### Navbar — 8 layouts

- `minimal-center` — Simple logo and tight text links with optional small CTA.
- `split-logo` — Logo anchored left, nav centered and action on the right.
- `floating-pill` — Floating rounded capsule navigation with subtle shadow and backdrop.
- `transparent-overlay` — Image-hero overlaid header that becomes solid on scroll.
- `editorial-topline` — Tiny utility strip above a spacious wordmark-style navigation.
- `sidebar-desktop` — Editorial left sidebar with pinned wordmark and vertical links.
- `mega-menu` — Desktop category flyout with mobile accessible disclosure panels.
- `mobile-drawer` — Compact desktop navigation paired with real accessible mobile drawer.

### Features — 10 layouts

- `bento` — Unequal-size product capabilities in a true bento composition.
- `alternating` — Alternating image and copy feature rows.
- `split-mockup` — Large app or product screenshot paired with benefit checklist.
- `tabbed-showcase` — Interactive category tabs that swap one shared visual.
- `accordion-preview` — Expanding benefit list that updates an adjacent image.
- `numbered-steps` — Oversized sequential benefit numbers with explanatory copy.
- `icon-cards` — Simple icon tiles with heading and short description.
- `fullwidth-statement` — Headline-led proof sections with strategic tiny details.
- `comparison-visual` — Show before/after workflow through a clear pair of panels.
- `sticky-feature-rail` — Sticky product screenshot with progressively revealed narrative panels.

### Faq — 6 layouts

- `accordion` — Accessible single-column disclosure list.
- `two-column` — Question list grouped in two balanced columns.
- `categorized-tabs` — FAQ categories with keyboard accessible tabs.
- `editorial-list` — Minimal typography-driven rows with expandable responses.
- `split-help` — FAQ accordion beside support contact or help photo.
- `search-filtered` — Client-side keyword search and category filter with clear empty state.

### Stats — 6 layouts

- `counter-row` — Compact 3–4 proof statistics separated by rules.
- `editorial-numbers` — Gigantic stacked numbers with supporting context.
- `image-counter` — Photographic panel with small verified figures at the edge.
- `bento-metrics` — Unequal impact tiles blending numbers and labels.
- `timeline-growth` — Milestone metric history on a horizontal/vertical timeline.
- `case-results` — Before/after measured business results with citations.

### Team — 6 layouts

- `portrait-grid` — Consistent portrait grid with names and roles.
- `editorial-duo` — Two oversized key leadership portraits with bios.
- `asymmetric-portraits` — Editorial mosaic of team photography.
- `split-founder` — Founder story with image and credentials.
- `compact-list` — Text-only staff roster with roles and contact links.
- `carousel-people` — Responsive accessible portrait carousel.

### Process — 6 layouts

- `timeline` — Vertical timeline with numbered milestones.
- `steps-grid` — Three- or four-step cards with strong numerical hierarchy.
- `alternating-process` — Alternating illustrated process stages.
- `horizontal-rule` — Minimal horizontal numbered sequence with responsive vertical fallback.
- `sticky-steps` — Sticky imagery and scrolling explanatory stages.
- `accordion-stages` — Collapsible process detail, each stage with clear defaults.

### Logos — 4 layouts

- `mono-grid` — Quiet monochrome logo cloud in a tidy grid.
- `inline-strip` — One-line horizontal partner logo strip.
- `marquee` — Slow optional marquee with static fallback.
- `featured-partner` — One emphasized partner case beside a compact remaining logo grid.

### Portfolio — 8 layouts

- `editorial-case-grid` — Selected project imagery with year, discipline and caption.
- `fullwidth-projects` — Full bleed alternating project images and descriptive rows.
- `bento-work` — A focal case study and smaller work entries in an asymmetric grid.
- `horizontal-projects` — Wide slideable project gallery with accessible controls.
- `numbered-cases` — Text-led numbered project index with small previews.
- `case-study-feature` — Single major result/project and two supporting highlights.
- `filterable-projects` — Category filter and responsive work grid with sensible default.
- `split-case-studies` — Case entries with visual and outcome positioned in two-column rows.

### Blog — 5 layouts

- `editorial-grid` — One main article and supporting editorial cards.
- `magazine` — Magazine-inspired multicolumn stories and category labels.
- `minimal-list` — Typographic article index with dates and short excerpts.
- `featured-story` — Full-width featured post followed by recent story list.
- `journal-cards` — Photo-forward journal cards with reading metadata.

### Menu — 6 layouts

- `editorial-menu` — Restaurant menu divided into sections, fine rules and prices.
- `two-column` — Balanced two-column food and drink list.
- `featured-dishes` — Dish photography paired with names, descriptions and prices.
- `category-tabs` — Accessible food category tabs with complete menus.
- `tasting-menu` — Fixed-course fine dining menu with matching narrative hierarchy.
- `cafe-board` — Compact chalkboard-inspired list with restrained decor.

### Booking — 5 layouts

- `appointment-card` — A single appointment request/booking action card with clear provider link.
- `split-reservation` — Editorial booking invite beside a real calendar or scheduling embed.
- `date-picker` — Appointment request UI wired to live availability or marked request-only.
- `consultation` — Service selection, contact details and inquiry submission.
- `reservation-banner` — Compact persistent reservation CTA that opens proper booking flow.

### Locations — 4 layouts

- `location-grid` — Branches in cards with address, hours and map directions.
- `map-list` — Map beside synchronized list of locations.
- `editorial-branches` — Large typography branch index with visual or contact detail.
- `storefront-cards` — Branch storefront photography with individual directions and hours.

## Whole website blueprints

These are coordinated page compositions; each list item is `type:variant`. They require new React sections before deployment.

### Atelier Maison (`atelier-maison`)

- Style: **luxury** | Best for: Interior design & boutique studios | Colors: #F5F0E7, #25201C, #7A5A42
- Flow: `navbar:editorial-topline` → `hero:editorial-offset` → `logos:mono-grid` → `about:founder-portrait` → `portfolio:editorial-case-grid` → `services:numbered-list` → `testimonials:featured-quote` → `cta:editorial-giant` → `contact:editorial-address` → `footer:editorial-wordmark`

### Noir Collection (`noir-collection`)

- Style: **luxury** | Best for: Luxury watches, jewelry & objects | Colors: #171615, #F4EFE7, #C4A579
- Flow: `navbar:transparent-overlay` → `hero:luxury-centered` → `gallery:lookbook` → `about:manifesto` → `services:spotlight-tiles` → `testimonials:dark-feature` → `cta:fullbleed-type` → `contact:editorial-address` → `footer:dark-luxury`

### Maison Réserve (`maison-reserve`)

- Style: **luxury** | Best for: Boutique hotels & hospitality | Colors: #142D26, #F6F1E8, #C1A46C
- Flow: `navbar:transparent-overlay` → `hero:fullscreen-image` → `booking:reservation-banner` → `features:bento` → `gallery:asymmetric-grid` → `about:editorial-story` → `testimonials:quote-carousel` → `locations:editorial-branches` → `cta:split-image` → `footer:mega-columns`

### The Tasting Room (`the-tasting-room`)

- Style: **luxury** | Best for: Fine dining restaurants | Colors: #201B18, #F2EAE0, #B59C72
- Flow: `navbar:minimal-center` → `hero:photo-frame` → `about:editorial-story` → `menu:tasting-menu` → `gallery:editorial-tiles` → `testimonials:featured-quote` → `booking:split-reservation` → `contact:editorial-address` → `footer:dark-luxury`

### Lumière Studio (`lumiere-studio`)

- Style: **luxury** | Best for: Fine art photography | Colors: #1C1D1E, #F5F5F1, #A5A8AA
- Flow: `navbar:split-logo` → `hero:photo-triptych` → `portfolio:fullwidth-projects` → `about:founder-portrait` → `services:editorial-table` → `testimonials:quote-carousel` → `cta:fullbleed-type` → `contact:editorial-address` → `footer:editorial-wordmark`

### Journal Couture (`journal-couture`)

- Style: **luxury** | Best for: Fashion labels & editorial showcases | Colors: #F5EDE7, #4C2632, #8E484E
- Flow: `navbar:editorial-topline` → `hero:horizontal-reveal` → `gallery:lookbook` → `about:manifesto` → `portfolio:editorial-case-grid` → `blog:magazine` → `cta:editorial-giant` → `footer:editorial-wordmark`

### Prestige Properties (`prestige-properties`)

- Style: **luxury** | Best for: Premium real estate | Colors: #F7F4EF, #242B2B, #957759
- Flow: `navbar:split-logo` → `hero:split-overlap` → `stats:counter-row` → `portfolio:bento-work` → `features:alternating` → `team:portrait-grid` → `testimonials:case-study` → `contact:map-right` → `footer:mega-columns`

### Northstar Advisory (`northstar-advisory`)

- Style: **professional** | Best for: Consulting & professional services | Colors: #F5F7F8, #172A3A, #305779
- Flow: `navbar:split-logo` → `hero:split-right` → `logos:mono-grid` → `services:editorial-table` → `features:alternating` → `stats:editorial-numbers` → `team:compact-list` → `testimonials:case-study` → `faq:split-help` → `contact:split` → `footer:mega-columns`

### Foundation Legal (`foundation-legal`)

- Style: **professional** | Best for: Law firms | Colors: #F7F5F0, #283B33, #536A58
- Flow: `navbar:editorial-topline` → `hero:typographic-only` → `about:stats-split` → `services:numbered-list` → `team:editorial-duo` → `process:timeline` → `testimonials:featured-quote` → `faq:accordion` → `contact:contact-cards` → `footer:dark-luxury`

### Clearview Health (`clearview-health`)

- Style: **professional** | Best for: Clinics & wellness practices | Colors: #F4F8F6, #193E46, #327B7D
- Flow: `navbar:split-logo` → `hero:portrait-aside` → `services:icon-strips` → `team:portrait-grid` → `process:steps-grid` → `testimonials:rating-strip` → `faq:two-column` → `booking:consultation` → `locations:location-grid` → `footer:mega-columns`

### Construct Studio (`construct-studio`)

- Style: **professional** | Best for: Architecture & construction | Colors: #EAE5DF, #352F2C, #755845
- Flow: `navbar:minimal-center` → `hero:photo-frame` → `portfolio:fullwidth-projects` → `about:editorial-story` → `services:alternating-rows` → `process:horizontal-rule` → `stats:counter-row` → `cta:split-image` → `contact:map-right` → `footer:editorial-wordmark`

### Craft & Co. (`craft-and-co`)

- Style: **minimal** | Best for: Creative studios & makers | Colors: #FAF8F4, #252421, #796B59
- Flow: `navbar:minimal-center` → `hero:typographic-only` → `portfolio:editorial-case-grid` → `about:overlapping-images` → `services:numbered-list` → `testimonials:featured-quote` → `contact:editorial-address` → `footer:minimal-inline`

### Quiet Space (`quiet-space`)

- Style: **minimal** | Best for: Wellness & interiors | Colors: #EFF0EE, #303536, #5C716A
- Flow: `navbar:floating-pill` → `hero:minimal-border` → `about:image-right` → `services:photo-cards` → `gallery:asymmetric-grid` → `testimonials:quote-carousel` → `booking:appointment-card` → `contact:simple` → `footer:minimal-inline`

### Bean & Stone (`bean-and-stone`)

- Style: **minimal** | Best for: Coffee shops & cafés | Colors: #F4EEE7, #352C26, #957257
- Flow: `navbar:split-logo` → `hero:image-mosaic` → `about:founder-portrait` → `menu:cafe-board` → `gallery:masonry` → `testimonials:rating-strip` → `locations:storefront-cards` → `contact:editorial-address` → `footer:newsletter-rich`

### Line & Form (`line-and-form`)

- Style: **minimal** | Best for: Personal and creative portfolios | Colors: #FAF8F4, #252421, #796B59
- Flow: `navbar:sidebar-desktop` → `hero:editorial-oversized` → `portfolio:numbered-cases` → `about:editorial-story` → `process:horizontal-rule` → `blog:minimal-list` → `cta:minimal-inline` → `footer:minimal-inline`

### Horizon Labs (`horizon-labs`)

- Style: **modern** | Best for: AI & SaaS products | Colors: #14131C, #F8F7FC, #A998FF
- Flow: `navbar:floating-pill` → `hero:dashboard-preview` → `logos:inline-strip` → `features:bento` → `features:tabbed-showcase` → `stats:bento-metrics` → `pricing:featured-plan` → `faq:categorized-tabs` → `cta:gradient-panel` → `footer:mega-columns`

### Mintflow (`mintflow`)

- Style: **modern** | Best for: Fintech & developer tools | Colors: #0D2021, #EEF9F3, #63C5A4
- Flow: `navbar:split-logo` → `hero:split-right` → `logos:mono-grid` → `features:split-mockup` → `features:accordion-preview` → `testimonials:case-study` → `pricing:comparison-table` → `faq:accordion` → `cta:gradient-panel` → `footer:mega-columns`

### Signal Works (`signal-works`)

- Style: **modern** | Best for: Product agencies & digital studios | Colors: #F5F1EB, #282D2A, #A44935
- Flow: `navbar:floating-pill` → `hero:bento-showcase` → `portfolio:bento-work` → `services:split-feature` → `process:sticky-steps` → `testimonials:editorial-wall` → `cta:editorial-giant` → `contact:dark-panel` → `footer:editorial-wordmark`

### Cobalt Platform (`cobalt-platform`)

- Style: **modern** | Best for: B2B software | Colors: #F7F9FC, #172B4D, #4165BD
- Flow: `navbar:mega-menu` → `hero:dashboard-preview` → `logos:mono-grid` → `features:alternating` → `features:tabbed-showcase` → `stats:case-results` → `pricing:toggle-plans` → `faq:search-filtered` → `cta:minimal-inline` → `footer:mega-columns`

### Frame Social (`frame-social`)

- Style: **modern** | Best for: Marketing & content studios | Colors: #111B1F, #F5F7F8, #E4A07D
- Flow: `navbar:transparent-overlay` → `hero:video-background` → `portfolio:filterable-projects` → `services:bento` → `stats:editorial-numbers` → `testimonials:video-reviews` → `blog:journal-cards` → `cta:fullbleed-type` → `contact:contact-cards` → `footer:editorial-wordmark`

### Barber Club (`barber-club`)

- Style: **luxury** | Best for: Barbershops & grooming | Colors: #171615, #F4EFE7, #C4A579
- Flow: `navbar:transparent-overlay` → `hero:split-overlap` → `about:founder-portrait` → `services:editorial-table` → `gallery:asymmetric-grid` → `team:portrait-grid` → `testimonials:rating-strip` → `booking:reservation-banner` → `contact:map-right` → `footer:dark-luxury`

### The Salon Edit (`the-salon-edit`)

- Style: **minimal** | Best for: Beauty salons & stylists | Colors: #F5EDE7, #4C2632, #8E484E
- Flow: `navbar:minimal-center` → `hero:photo-triptych` → `services:photo-cards` → `gallery:lookbook` → `team:portrait-grid` → `testimonials:quote-carousel` → `booking:appointment-card` → `contact:contact-cards` → `footer:newsletter-rich`

### Field Notes (`field-notes`)

- Style: **minimal** | Best for: Bloggers & editorial publications | Colors: #F5F0E7, #25201C, #7A5A42
- Flow: `navbar:editorial-topline` → `hero:typographic-only` → `blog:magazine` → `blog:minimal-list` → `about:editorial-story` → `logos:inline-strip` → `cta:minimal-inline` → `footer:newsletter-rich`

### Harbor Homes (`harbor-homes`)

- Style: **professional** | Best for: Home service professionals | Colors: #F5F7F8, #172A3A, #305779
- Flow: `navbar:split-logo` → `hero:split-right` → `stats:counter-row` → `services:photo-cards` → `process:steps-grid` → `gallery:before-after` → `testimonials:rating-strip` → `faq:accordion` → `booking:consultation` → `contact:map-right` → `footer:mega-columns`

## Practical implementation phases

### Phase 1 — Highest visual impact (deliver first)

- Implement new hero variants: `editorial-oversized`, `editorial-offset`, `photo-frame`, `bento-showcase`, `luxury-centered`, `dashboard-preview`, `photo-triptych`, `typographic-only`.
- Implement services `bento`, `photo-cards`, `numbered-list`, `alternating-rows`.
- Implement gallery `editorial-tiles`, `asymmetric-grid`, `lookbook`, `hover-captions`.
- Implement navbar `minimal-center`, `split-logo`, `floating-pill`, `transparent-overlay`.
- Implement footer `mega-columns`, `editorial-wordmark`, `minimal-inline`.
- Implement about `editorial-story`, `founder-portrait`, `manifesto`.
- Add 8 complete preset flows whose dependencies are now implemented; if they are not, gracefully substitute an existing variant with the same section type.

### Phase 2 — Broad coverage

- Add FAQ, features, portfolio, process, team, stats, logos, and essential booking/menu for real businesses.
- Implement the remaining static proposed variants.
- Add client thumbnail gallery, content-aware recommendations and snapshot/storybook visual tests.

### Phase 3 — Interaction + hard cases

- Implement carousels, before/after, tab panels, sticky scrolling, video, gallery lightbox, forms and map interactions.
- Integrate only real booking or appointment request flows; no fake availability, testimonials or proof figures.
- Maintain a regression matrix across four design styles and light/dark color palettes.

## Acceptance criteria

- Existing 25 variants render unchanged and previously saved configs remain valid.
- New variant ID can never be selected before its React implementation is released.
- All implemented variants have previews, required prop schemas, responsive/mobile design and tests.
- Backend and frontend catalogs agree; API rejects unknown IDs/unsupported required content.
- No blank image panels, invalid links, inaccessible controls, overflow on 320px or missing focus indicators.
- At least 8 complete site presets demonstrate visibly different layouts, not only changed colors.
- `npm run lint`, TypeScript checks, frontend tests, backend pytest and production build pass.

## Reference libraries (layout inspiration; do not copy premium code)

- Framer Marketplace: https://www.framer.com/marketplace/templates/
- Webflow templates: https://webflow.com/templates
- Webflow luxury templates: https://webflow.com/templates/search/luxury
- Relume library: https://www.relume.ai/resources/docs/how-to-use-the-relume-webflow-library
- Shadcnblocks hero: https://www.shadcnblocks.com/blocks/hero
- Shadcnblocks features: https://www.shadcnblocks.com/blocks/feature
- Shadcn.io hero library: https://www.shadcn.io/hero-block
- Tailwind Plus marketing sections: https://tailwindcss.com/plus/ui-blocks/documentation/using-html

## Instructions to Cursor

1. Start by inspecting the actual repository versions of referenced files; do not assume this export reflects newer changes.
2. Compare current files to this catalog and prepare a plan with dependencies, then implement Phase 1 in small validated batches.
3. Do not modify production data, paid services, credentials or deployment settings.
4. Ask me only when a decision or credential is genuinely required; otherwise choose safe defaults.
5. At the end, report implemented vs proposed counts, tests, remaining variants and screenshot preview paths.