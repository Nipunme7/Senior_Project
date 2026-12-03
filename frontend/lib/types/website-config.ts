/**
 * WebsiteConfig is the structured representation of a generated site.
 * React maps stable section type IDs (hero, services, gallery, …)
 * to reusable components. AI must never reference source filenames.
 */

export const DESIGN_STYLES = [
  "luxury",
  "minimal",
  "modern",
  "professional",
  "playful",
  "ai-choose",
] as const;

export type DesignStyle = (typeof DESIGN_STYLES)[number];

export const SECTION_TYPES = [
  "navbar",
  "hero",
  "about",
  "services",
  "pricing",
  "gallery",
  "testimonials",
  "cta",
  "contact",
  "footer",
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export const NAVBAR_VARIANTS = [
  "minimal-center",
  "split-logo",
  "floating-pill",
  "transparent-overlay",
] as const;

export type NavbarVariant = (typeof NAVBAR_VARIANTS)[number];

export const HERO_VARIANTS = [
  "centered",
  "split-left",
  "split-right",
  "fullscreen-image",
  "video-background",
  "editorial-oversized",
  "editorial-offset",
  "luxury-centered",
  "photo-triptych",
  "typographic-only",
] as const;

export type HeroVariant = (typeof HERO_VARIANTS)[number];

export const ABOUT_VARIANTS = [
  "text-only",
  "image-left",
  "image-right",
  "fullscreen-image",
  "editorial-story",
  "founder-portrait",
  "manifesto",
] as const;

export type AboutVariant = (typeof ABOUT_VARIANTS)[number];

export const SERVICES_VARIANTS = [
  "cards",
  "list",
  "icon-grid",
  "bento",
  "photo-cards",
  "numbered-list",
  "alternating-rows",
] as const;

export type ServicesVariant = (typeof SERVICES_VARIANTS)[number];

export const PRICING_VARIANTS = ["cards", "simple-list"] as const;

export type PricingVariant = (typeof PRICING_VARIANTS)[number];

export const GALLERY_VARIANTS = [
  "grid",
  "masonry",
  "featured",
  "editorial-tiles",
  "asymmetric-grid",
  "lookbook",
  "hover-captions",
] as const;

export type GalleryVariant = (typeof GALLERY_VARIANTS)[number];

export const TESTIMONIALS_VARIANTS = ["cards", "featured-quote"] as const;

export type TestimonialsVariant = (typeof TESTIMONIALS_VARIANTS)[number];

export const CTA_VARIANTS = ["simple", "banner", "image-background"] as const;

export type CtaVariant = (typeof CTA_VARIANTS)[number];

export const CONTACT_VARIANTS = ["simple", "split", "map-right"] as const;

export type ContactVariant = (typeof CONTACT_VARIANTS)[number];

export const FOOTER_VARIANTS = [
  "basic",
  "mega-columns",
  "editorial-wordmark",
  "minimal-inline",
] as const;

export type FooterVariant = (typeof FOOTER_VARIANTS)[number];

export interface ThemeConfig {
  style: DesignStyle;
  /** Page / base surface */
  primaryColor: string;
  /** Main text and contrast panels */
  secondaryColor: string;
  /** Highlights, CTAs, kickers */
  accentColor: string;
  /** Whole-site template recipe ID (locks section variants). */
  templateId?: string;
  /** Recipe version persisted so registry updates do not silently redesign live sites. */
  templateVersion?: number;
  /** Set after Gemini visual QA against a rendered snapshot. */
  visualQaPassed?: boolean;
}

export interface MediaAsset {
  id: string;
  type: "image" | "video";
  url: string;
  alt: string;
}

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
  linkedin?: string;
  tiktok?: string;
  youtube?: string;
}

export interface NavLink {
  label: string;
  href: string;
}

/** How the open hamburger panel looks on phones. */
export type NavbarMobileMenuStyle = "solid" | "frosted" | "clear";
export type NavbarBrandSide = "left" | "right";
export type NavbarLinksAlign = "left" | "center" | "right";
/** @deprecated Prefer numeric linkGap 1–10. */
export type NavbarLinkGap = "sm" | "md" | "lg" | "xl" | number;

export interface NavbarProps {
  brandName?: string;
  links?: NavLink[];
  ctaLabel?: string;
  ctaHref?: string;
  /** Mobile open-menu panel. Default: clear on overlay nav, solid otherwise. */
  mobileMenuStyle?: NavbarMobileMenuStyle;
  /** Brand / logo side. Default left. */
  brandSide?: NavbarBrandSide;
  /** Where the text links sit between brand and CTA. Default center. */
  linksAlign?: NavbarLinksAlign;
  /** Space between menu buttons — scale 1–10 (legacy sm|md|lg|xl still accepted). */
  linkGap?: NavbarLinkGap;
  /** Brand name size scale 1–60 (word height). */
  brandSize?: number;
  /** Menu link size scale 1–60 (word height). */
  linkSize?: number;
  /** Solid CTA button (e.g. Visit) size scale 1–60 (word height). */
  ctaSize?: number;
  /**
   * @deprecated Ignored by the renderer. Extreme stored values used to
   * translate Brand/Visit off-canvas. Use brandSide / linksAlign instead.
   */
  brandOffsetX?: number;
  /**
   * @deprecated Ignored by the renderer. Use linksAlign instead.
   */
  linksOffsetX?: number;
  /**
   * @deprecated Ignored by the renderer — was clipping Visit past the viewport.
   */
  ctaOffsetX?: number;
  /** Navbar vertical padding / bar height scale 1–10. */
  barHeight?: number;
  /** Catalog font id for brand. */
  brandFont?: string;
  /** Catalog font id for menu links. */
  linkFont?: string;
}

/** Solid = filled chip; ghost = outline / see-through over photos. */
export type HeroCtaStyle = "solid" | "ghost";

export type HeroTextAlign = "left" | "center" | "right";
/** Shared heading/subheading placement for content sections (legacy). */
export type SectionTextAlign = "left" | "center" | "right";
export type HeroHeadlineSize = "sm" | "md" | "lg" | "xl" | number;
export type HeroSubheadlineSize = "sm" | "md" | "lg" | number;
/** Legacy: sans | serif | italic — prefer headingFont / subheadingFont ids. */
export type HeroTextStyle = "sans" | "serif" | "italic" | string;

/** Shared owner typography knobs (sliders + font catalog). */
export interface SectionTypographyProps {
  /** Horizontal text position 0–100 (0 left, 50 center, 100 right). */
  textOffsetX?: number;
  /** Vertical text position 0–100 for overlay bands (0 top, 100 bottom). */
  textOffsetY?: number;
  /** Heading size scale 1–60. */
  headingSize?: number;
  /** Subheading size scale 1–60. */
  subheadingSize?: number;
  /** Catalog font id for heading (see SITE_FONTS). */
  headingFont?: string;
  /** Catalog font id for subheading. */
  subheadingFont?: string;
  /**
   * Heading color: auto | ink | accent | primary | white | muted | #hex.
   * Brand tokens track theme CSS variables.
   */
  headingColor?: string;
  /** Subheading color — same tokens / hex as headingColor. */
  subheadingColor?: string;
  /**
   * Optional title line above the heading (owner-written, not the studio tab).
   * Gets the same size / font / color sliders as heading & subheading.
   */
  titleText?: string;
  titleSize?: number;
  titleFont?: string;
  titleColor?: string;
  /** Body paragraph size scale 1–60. */
  bodySize?: number;
  /** Photo size scale 1–30 in split layouts (5 = default). */
  imageSize?: number;
  /** Photo horizontal position 0–100 (same contract as textOffsetX). */
  imageOffsetX?: number;
  /** Photo vertical position 0–100 (same contract as textOffsetY). */
  imageOffsetY?: number;
  /**
   * Shared left/center/right for copy. Per-line keys below win when set.
   * Independent of Left/Right position sliders.
   */
  textAlign?: SectionTextAlign;
  titleAlign?: SectionTextAlign;
  headingAlign?: SectionTextAlign;
  subheadingAlign?: SectionTextAlign;
  /** Paragraphs in story/about-style sections. */
  bodyAlign?: SectionTextAlign;
  /**
   * Vertical padding / section height scale 1–10.
   * 5 = original default; 1 is short.
   */
  sectionHeight?: number;
}

export interface HeroProps extends SectionTypographyProps {
  headline: string;
  subheadline?: string;
  eyebrow?: string;
  ctaLabel?: string;
  ctaHref?: string;
  /** Primary CTA fill. Default solid. */
  ctaStyle?: HeroCtaStyle;
  /** Second button label (e.g. Learn More). Empty / omit to hide. */
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  /** Second button fill. Default solid so it stays visible on hero photos. */
  secondaryCtaStyle?: HeroCtaStyle;
  /** @deprecated Prefer textOffsetX slider. */
  textAlign?: HeroTextAlign;
  /** @deprecated Prefer headingSize number 1–10. */
  headlineSize?: HeroHeadlineSize;
  /** @deprecated Prefer headingFont catalog id. */
  headlineStyle?: HeroTextStyle;
  /** @deprecated Prefer subheadingSize number 1–10. */
  subheadlineSize?: HeroSubheadlineSize;
  /** @deprecated Prefer subheadingFont catalog id. */
  subheadlineStyle?: HeroTextStyle;
  /** Horizontal inset from the viewport edges. Default md. */
  sideInset?: "none" | "sm" | "md" | "lg" | "xl";
  /** Top / bottom breathing room around the hero copy. Default md. */
  verticalInset?: "none" | "sm" | "md" | "lg" | "xl";
  /**
   * Soft white/theme wash at the bottom of full-bleed photos.
   * Default none — the old always-on fade was eating the image.
   */
  bottomFade?: "none" | "soft";
  /** How the hero photo fills the frame. cover may crop; contain shows all. */
  imageFit?: "cover" | "contain";
  /** Focal point when using cover. */
  imagePosition?: "center" | "top" | "bottom";
  /**
   * Darkening veil over the hero photo (for text contrast).
   * Default light — medium/heavy dim the picture a lot.
   */
  mediaVeil?: "none" | "light" | "medium" | "heavy";
}

export interface AboutProps extends SectionTypographyProps {
  heading?: string;
  /** Short line under the heading (preferred). Falls back to body in renderers. */
  subheading?: string;
  body: string;
  /** Extra body copy as separate paragraphs (preferred over one body blob). */
  paragraphs?: string[];
  pullQuote?: string;
  principles?: string[];
  imageFit?: "cover" | "contain";
  imagePosition?: "center" | "top" | "bottom";
  /** Fullscreen story band: dimming over the photo for text contrast. */
  mediaVeil?: "none" | "light" | "medium" | "heavy";
}

export interface ServiceItem {
  name: string;
  description?: string;
  price?: string;
}

export interface ServicesProps extends SectionTypographyProps {
  heading?: string;
  subheading?: string;
  items: ServiceItem[];
  /** Photo cards: contain avoids chopping products (bottles, plates). */
  imageFit?: "cover" | "contain";
  imagePosition?: "center" | "top" | "bottom";
}

export interface PricingItem {
  name: string;
  price: string;
  description?: string;
  features?: string[];
}

export interface PricingProps extends SectionTypographyProps {
  heading?: string;
  subheading?: string;
  items: PricingItem[];
}

export interface GalleryProps extends SectionTypographyProps {
  heading?: string;
  subheading?: string;
  imageFit?: "cover" | "contain";
  imagePosition?: "center" | "top" | "bottom";
}

export interface TestimonialItem {
  quote: string;
  name: string;
  role?: string;
}

export interface TestimonialsProps extends SectionTypographyProps {
  heading?: string;
  subheading?: string;
  items: TestimonialItem[];
}

export interface CtaProps extends SectionTypographyProps {
  heading: string;
  /** Short line under the heading (preferred). Falls back to body. */
  subheading?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface ContactProps extends SectionTypographyProps {
  heading?: string;
  subheading?: string;
  address?: string;
  phone?: string;
  email?: string;
  hours?: string;
  mapEmbedUrl?: string;
  social?: SocialLinks;
}

export interface FooterProps {
  tagline?: string;
  copyright?: string;
  brandName?: string;
  links?: NavLink[];
  social?: SocialLinks;
  /** Brand / tagline size scale 1–60. */
  brandSize?: number;
  /** Footer link size scale 1–60. */
  linkSize?: number;
  brandFont?: string;
  linkFont?: string;
  /** Vertical padding scale 1–10 (5 = original). */
  sectionHeight?: number;
}

interface SectionBase {
  id: string;
  /**
   * Owner-facing name for this section (studio tabs, editor, menu default).
   * Not the catalog type label (“Offer page”) — e.g. “Wines”, “Our story”.
   */
  title?: string;
  /**
   * blank = custom page (hero-like fullscreen photo + heading/subheading).
   * ready / omit = normal catalog template section.
   */
  studioMode?: "blank" | "ready";
  mediaIds?: string[];
  /**
   * Optional phone-only media. When set, the public renderer uses these
   * images below the `md` breakpoint; desktop keeps `mediaIds`.
   * Empty / omit → phone uses the same photos as desktop.
   */
  mobileMediaIds?: string[];
  /**
   * Optional phone-only style/position overrides (e.g. textOffsetX, headingSize,
   * imagePosition). Merged over `props` ONLY below the `md` breakpoint (<768px);
   * tablet, laptop and desktop always use `props`. Wording/content is never
   * overridden — only keys in PHONE_OVERRIDABLE_PROP_KEYS.
   */
  mobileProps?: SectionMobileProps;
}

/** Scalar style values a phone can override (mirrors Pydantic). */
export type PhoneOverrideValue = string | number | boolean;
export type SectionMobileProps = Record<string, PhoneOverrideValue>;

export interface NavbarSectionConfig extends SectionBase {
  type: "navbar";
  variant: NavbarVariant;
  props: NavbarProps;
}

export interface HeroSectionConfig extends SectionBase {
  type: "hero";
  variant: HeroVariant;
  props: HeroProps;
}

export interface AboutSectionConfig extends SectionBase {
  type: "about";
  variant: AboutVariant;
  props: AboutProps;
}

export interface ServicesSectionConfig extends SectionBase {
  type: "services";
  variant: ServicesVariant;
  props: ServicesProps;
}

export interface PricingSectionConfig extends SectionBase {
  type: "pricing";
  variant: PricingVariant;
  props: PricingProps;
}

export interface GallerySectionConfig extends SectionBase {
  type: "gallery";
  variant: GalleryVariant;
  props: GalleryProps;
}

export interface TestimonialsSectionConfig extends SectionBase {
  type: "testimonials";
  variant: TestimonialsVariant;
  props: TestimonialsProps;
}

export interface CtaSectionConfig extends SectionBase {
  type: "cta";
  variant: CtaVariant;
  props: CtaProps;
}

export interface ContactSectionConfig extends SectionBase {
  type: "contact";
  variant: ContactVariant;
  props: ContactProps;
}

export interface FooterSectionConfig extends SectionBase {
  type: "footer";
  variant: FooterVariant;
  props: FooterProps;
}

export type SiteSection =
  | NavbarSectionConfig
  | HeroSectionConfig
  | AboutSectionConfig
  | ServicesSectionConfig
  | PricingSectionConfig
  | GallerySectionConfig
  | TestimonialsSectionConfig
  | CtaSectionConfig
  | ContactSectionConfig
  | FooterSectionConfig;

export interface WebsiteConfig {
  siteName: string;
  theme: ThemeConfig;
  sections: SiteSection[];
}
