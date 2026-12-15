import type {
  SectionType,
  SiteSection,
  WebsiteConfig,
} from "@/lib/types/website-config";
import type { StoryPhotoRole } from "@/lib/owner/story-prototype";
import { hrefForSectionTarget, resolveSectionId } from "@/lib/sites/section-anchors";

/**
 * Guided studio — users edit pages; we wire nav targets automatically.
 * No raw https typing. “Another page” = another section we create + guide.
 */

export interface GuidedBeat {
  type: SectionType;
  title: string;
  why: string;
  questions: string[];
  storyRole?: StoryPhotoRole;
  minPhotos: number;
  optional?: boolean;
}

export const GUIDED_STUDIO_BEATS: GuidedBeat[] = [
  {
    type: "navbar",
    title: "Top menu",
    why: "Name your buttons. We decide where they go — you just edit each page.",
    questions: [
      "Does the brand name look right?",
      "For each button: stay on the main page, or open another page we’ll build with you?",
    ],
    minPhotos: 0,
  },
  {
    type: "hero",
    title: "Main front page",
    why: "The big first screen — strong photo + short headline, like your reference.",
    questions: [
      "Upload the opening photo that matches your reference vibe.",
      "Keep the headline short — your business name is fine.",
      "Tweak the button text if you want a clearer next step.",
    ],
    storyRole: "front",
    minPhotos: 1,
  },
  {
    type: "services",
    title: "Offer page",
    why: "What you sell or serve — we’ll guide the copy and photos.",
    questions: [
      "List a few offerings in plain words.",
      "Add a photo that shows the work or menu.",
    ],
    storyRole: "offer",
    minPhotos: 1,
  },
  {
    type: "about",
    title: "Story page",
    why: "Who you are — people, place, or history.",
    questions: [
      "Write one true sentence about the business.",
      "Add a photo of the place or people for the story layout.",
    ],
    storyRole: "about",
    minPhotos: 1,
  },
  {
    type: "contact",
    title: "Visit page",
    why: "How to reach you — hours, phone, address.",
    questions: [
      "Check phone, email, hours, and address.",
      "Optional: add a closing atmosphere photo.",
    ],
    storyRole: "extra",
    minPhotos: 0,
  },
  {
    type: "gallery",
    title: "Gallery",
    why: "A photo set that shows the place, product, or craft.",
    questions: ["Add a few strong photos.", "Keep the heading short."],
    storyRole: "extra",
    minPhotos: 1,
    optional: true,
  },
  {
    type: "pricing",
    title: "Pricing",
    why: "Packages or price points in plain language.",
    questions: ["List real prices when you can.", "Keep package names short."],
    minPhotos: 0,
    optional: true,
  },
  {
    type: "testimonials",
    title: "Reviews",
    why: "Short quotes from real customers.",
    questions: ["Use real names when allowed.", "Keep quotes tight."],
    minPhotos: 0,
    optional: true,
  },
  {
    type: "cta",
    title: "Call to action",
    why: "A clear next step before the footer.",
    questions: ["One strong line + one button."],
    minPhotos: 0,
    optional: true,
  },
  {
    type: "footer",
    title: "Footer",
    why: "Closing bar — location, phone, hours, social, and copyright. Only on the site if you add it.",
    questions: [
      "Check address, phone, email, and hours.",
      "Brand name and copyright sit with the contact details.",
    ],
    minPhotos: 0,
    optional: true,
  },
];

/** Always assembled even if not in the studio loop yet. */
export const GUIDED_STARTER_SECTIONS: SectionType[] = [
  "navbar",
  "hero",
];

/** Friendly “another page” destinations the AI/us can create. */
export const PAGE_DESTINATIONS: {
  type: SectionType;
  label: string;
  defaultButton: string;
  blurb: string;
}[] = [
  {
    type: "services",
    label: "Offer page",
    defaultButton: "Offer",
    blurb: "Menu, services, or what you sell",
  },
  {
    type: "about",
    label: "Story page",
    defaultButton: "Story",
    blurb: "About you, the place, or the team",
  },
  {
    type: "contact",
    label: "Visit page",
    defaultButton: "Visit",
    blurb: "Hours, address, and how to reach you",
  },
];

/** Section types owners can add from the studio (not navbar/hero/footer). */
export const ADDABLE_SECTION_TYPES: {
  type: SectionType;
  label: string;
  defaultButton: string;
  blurb: string;
}[] = [
  ...PAGE_DESTINATIONS,
  {
    type: "gallery",
    label: "Gallery",
    defaultButton: "Gallery",
    blurb: "Photos of the place or product",
  },
  {
    type: "pricing",
    label: "Pricing",
    defaultButton: "Pricing",
    blurb: "Packages or price list",
  },
  {
    type: "testimonials",
    label: "Reviews",
    defaultButton: "Reviews",
    blurb: "Customer quotes",
  },
  {
    type: "cta",
    label: "Call to action",
    defaultButton: "Next",
    blurb: "A closing invite before the footer",
  },
  {
    type: "footer",
    label: "Footer",
    defaultButton: "Footer",
    blurb: "Location, phone, hours, social, and copyright at the bottom",
  },
];

/**
 * Custom pages are always an about band (hero-like fullscreen photo + copy).
 * Multiple customs use about_02, about_03, …
 */
export const CUSTOM_PAGE_SECTION_TYPE: SectionType = "about";

/** @deprecated Use CUSTOM_PAGE_SECTION_TYPE — kept for older imports. */
export const BLANK_SECTION_TYPES: SectionType[] = [CUSTOM_PAGE_SECTION_TYPE];

/** Destinations owners can pick for a top-menu button (studio Edit drawer). */
export const MENU_LINK_DESTINATIONS: {
  type: SectionType;
  label: string;
  defaultButton: string;
}[] = [
  { type: "hero", label: "Main front", defaultButton: "Home" },
  ...PAGE_DESTINATIONS.map(({ type, label, defaultButton }) => ({
    type,
    label,
    defaultButton,
  })),
  { type: "gallery", label: "Gallery", defaultButton: "Gallery" },
  { type: "pricing", label: "Pricing", defaultButton: "Pricing" },
  { type: "testimonials", label: "Reviews", defaultButton: "Reviews" },
  { type: "cta", label: "Call to action", defaultButton: "Next" },
];

export function studioBeatsForSections(
  sectionTypes: SectionType[],
): GuidedBeat[] {
  const present = new Set(sectionTypes);
  return GUIDED_STUDIO_BEATS.filter((beat) => present.has(beat.type));
}

export function defaultGuidedSectionTypes(): SectionType[] {
  return [...GUIDED_STARTER_SECTIONS];
}

const _ADDABLE_TYPE_SET = new Set<SectionType>(
  [
    ...PAGE_DESTINATIONS.map((item) => item.type),
    "gallery",
    "pricing",
    "testimonials",
    "cta",
  ],
);

/**
 * Merge starter sections with any “another page” destinations from the nav.
 * Order: navbar → hero → destinations in navbar order → footer.
 */
export function sectionsFromNavLinks(
  links: EditableNavLink[],
): SectionType[] {
  const middle: SectionType[] = [];
  const seen = new Set<SectionType>();
  for (const link of links) {
    if (link.mode !== "page") continue;
    const type = link.target as SectionType;
    if (!_ADDABLE_TYPE_SET.has(type) || seen.has(type)) continue;
    middle.push(type);
    seen.add(type);
  }
  return ["navbar", "hero", ...middle];
}

/**
 * Reorder content sections to match navbar button order:
 * navbar → hero → each named menu destination (in button order) → leftover → footer.
 * Multiple Offer/Story/Visit pages are placed separately, by the owner's names.
 */
export function alignSectionsWithNavbarOrder(
  config: WebsiteConfig,
  preferredLinks?: EditableNavLink[] | null,
): WebsiteConfig {
  const sections = config.sections.slice();
  if (sections.length <= 1) return config;

  const remaining = new Map(sections.map((section) => [section.id, section]));

  function takeId(id: string | undefined): SiteSection | undefined {
    if (!id) return undefined;
    const next = remaining.get(id);
    if (!next) return undefined;
    remaining.delete(id);
    return next;
  }

  function takeType(type: string): SiteSection | undefined {
    for (const section of remaining.values()) {
      if (section.type === type) return takeId(section.id);
    }
    return undefined;
  }

  let links = preferredLinks ?? null;
  if (!links?.length) {
    const navbar = sections.find((section) => section.type === "navbar") as
      | { props?: { links?: { label?: string; href?: string }[] } }
      | undefined;
    const raw = navbar?.props?.links;
    if (Array.isArray(raw) && raw.length) {
      links = editableNavLinksFromHrefLinks(raw);
    }
  }

  const ordered: SiteSection[] = [];
  const navbar = takeType("navbar");
  if (navbar) ordered.push(navbar);
  const hero = takeType("hero");
  if (hero) ordered.push(hero);

  const anchors = sections.map((section) => ({
    id: section.id,
    type: section.type,
    title: section.title,
    props: section.props as object,
  }));

  for (const link of links ?? []) {
    if (link.mode === "scroll") continue;
    const id = resolveSectionId(anchors, link.target, link.label);
    if (!id) continue;
    const section = takeId(id);
    if (section && section.type !== "footer") {
      ordered.push(section);
    }
  }

  const leftovers: SiteSection[] = [];
  let footer: SiteSection | undefined;
  for (const section of sections) {
    if (!remaining.has(section.id)) continue;
    remaining.delete(section.id);
    if (section.type === "footer") {
      footer = section;
    } else {
      leftovers.push(section);
    }
  }
  ordered.push(...leftovers);
  if (footer) ordered.push(footer);

  return { ...config, sections: ordered };
}

export function referenceMatchTips(rationale?: string | null): string[] {
  const tips = [
    "Set each menu button: scroll the main page, or open another page — we’ll create that page and guide you (no links to type).",
    "On the main front page, upload one strong photo that matches your reference.",
    "Edit headlines and button names in plain words — we handle the wiring.",
  ];
  const note = rationale?.trim();
  if (note) {
    tips.unshift(`From your reference: ${note}`);
  }
  return tips;
}

export interface SectionAiGuide {
  /** Screenshot / match note, if the owner uploaded a reference. */
  look: string | null;
  /** Short do-this list for the open section only. */
  tips: string[];
}

/**
 * Editor card copy: the screenshot match note plus a few steps for this page.
 * Does not mix navbar wiring tips into hero, etc.
 */
export function buildSectionAiGuide(input: {
  sectionType: SectionType;
  rationale?: string | null;
  questions?: string[];
  coachNeeds?: string[];
  referenceHint?: string | null;
}): SectionAiGuide {
  const look =
    input.rationale?.trim() ||
    input.referenceHint?.trim() ||
    null;
  const fromCoach = (input.coachNeeds ?? [])
    .map((item) => item.trim())
    .filter(Boolean);
  const fromBeat = (input.questions ?? [])
    .map((item) => item.trim())
    .filter(Boolean);
  const tips = (fromBeat.length > 0 ? fromBeat : fromCoach).slice(0, 4);
  return { look, tips };
}

/** scroll = main front; page = another guided page we create (never a typed URL). */
export type NavLinkMode = "scroll" | "page";

export interface EditableNavLink {
  label: string;
  mode: NavLinkMode;
  /** hero for scroll; services|about|contact for page mode. */
  target: string;
}

export function hrefFromNavLink(link: EditableNavLink): string {
  if (link.mode === "scroll") {
    return "#hero_01";
  }
  const raw = link.target.replace(/^#/, "").trim();
  if (!raw) return "#hero_01";
  // Full section id (about_02) or bare type (about → about_01).
  if (raw.includes("_")) return `#${raw}`;
  return `#${raw}_01`;
}

export function editableNavFromHref(
  label: string,
  href: string,
): EditableNavLink {
  const trimmed = href.trim();
  if (trimmed.startsWith("#")) {
    const id = trimmed.slice(1);
    const type = id.split("_")[0] || "hero";
    if (type === "hero") {
      return { label, mode: "scroll", target: "hero" };
    }
    // Keep full id so custom about_02 menu buttons stay wired.
    return { label, mode: "page", target: id.includes("_") ? id : type };
  }
  // Legacy external URLs → Visit page (user never types URLs going forward).
  return { label, mode: "page", target: "contact" };
}

/** Map AI/backend nav hints into user-friendly scroll/page links (no https). */
export function navLinksFromHints(
  hints: { label: string; mode: string; target: string }[],
): EditableNavLink[] {
  const mapped: EditableNavLink[] = [];
  for (const hint of hints.slice(0, 3)) {
    const label = hint.label.trim() || "Link";
    // Do not invent Contact/Visit from external URLs — owners add that section later.
    if (hint.mode === "external" || hint.target.startsWith("http")) {
      mapped.push({ label, mode: "scroll", target: "hero" });
      continue;
    }
    const section = hint.target.replace(/^#/, "").split("_")[0] || "hero";
    if (section === "hero") {
      mapped.push({ label, mode: "scroll", target: "hero" });
    } else if (PAGE_DESTINATIONS.some((item) => item.type === section)) {
      // Hints may suggest Offer/Story labels, but starter still begins Home-only.
      // Keep non-contact page hints as labels pointing at hero until + Section.
      if (section === "contact") {
        mapped.push({ label, mode: "scroll", target: "hero" });
      } else {
        mapped.push({ label, mode: "page", target: section });
      }
    } else {
      mapped.push({ label, mode: "scroll", target: "hero" });
    }
  }
  return mapped.length ? mapped : [...DEFAULT_NAV_LINKS];
}

/**
 * True only for the empty row createOwnerSite inserts (or a missing config).
 * Never treat a real owner site as replaceable — even navbar/hero/footer only.
 */
export function isFactoryDraftConfig(
  config: WebsiteConfig | null | undefined,
): boolean {
  if (!config || config.sections.length === 0) return true;
  const extra = config.sections.filter(
    (section) =>
      section.type !== "navbar" &&
      section.type !== "hero" &&
      section.type !== "footer",
  );
  if (extra.length > 0) return false;
  const hero = config.sections.find((section) => section.type === "hero");
  if (!hero || hero.type !== "hero") return false;
  return /draft site/i.test(String(hero.props.subheadline ?? ""));
}

/**
 * Keep navbar / hero / footer plus only page sections the owner already has
 * (never re-introduce Contact from an old default menu).
 * Call this only on a brand-new factory draft skeleton — never on a saved site.
 */
export function pruneConfigToNavAndStarter(
  config: WebsiteConfig,
  links: EditableNavLink[],
): WebsiteConfig {
  const allowed = new Set<SectionType>(sectionsFromNavLinks(links));
  // Starter floor — even if nav is empty/weird. Footer stays only if already on the site.
  allowed.add("navbar");
  allowed.add("hero");
  if (config.sections.some((section) => section.type === "footer")) {
    allowed.add("footer");
  }

  const sections = config.sections.filter((section) =>
    allowed.has(section.type),
  );
  return withWorkingScrollNav({ ...config, sections }, links);
}

/**
 * Minimal start: Home only. Owners add Offer / Story / Visit (and sections)
 * themselves in studio — do not auto-create Contact.
 */
export const DEFAULT_NAV_LINKS: EditableNavLink[] = [
  { label: "Home", mode: "scroll", target: "hero" },
];

const _CONTENT_TYPES = new Set<SectionType>([
  "hero",
  "services",
  "about",
  "gallery",
  "pricing",
  "testimonials",
  "cta",
  "contact",
]);

function _sectionTypeFromHref(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed.startsWith("#")) return null;
  const type = trimmed.slice(1).split("_")[0]?.toLowerCase() || null;
  return type;
}

/** Guess which in-page section a label should scroll to. */
export function guessSectionFromNavLabel(label: string): SectionType | null {
  const low = label.toLowerCase();
  if (/(wine|offer|menu|service|shop|product|taste)/.test(low)) return "services";
  if (/(story|about|our story|team|history)/.test(low)) return "about";
  if (/(visit|contact|hours|location|find|book|reserve)/.test(low)) {
    return "contact";
  }
  if (/(home|main|explore|welcome)/.test(low)) return "hero";
  if (/gallery|photo|look/.test(low)) return "gallery";
  if (/price|pricing|rate/.test(low)) return "pricing";
  return null;
}

/** Fallback label when the menu would otherwise be empty. */
const AUTO_NAV_LABELS: Partial<Record<SectionType, string>> = {
  hero: "Home",
};

/**
 * Build navbar links from the owner's chosen buttons only.
 * Does NOT invent Gallery / Next / Offer entries for every section on the page —
 * those were confusing and looked hardcoded. Dead destinations remap to hero.
 * Multiple buttons may share a destination (different labels → same section).
 */
export function scrollNavbarLinksForConfig(
  sectionTypes: SectionType[],
  preferred?: EditableNavLink[] | null,
  sections?: readonly {
    id: string;
    type: string;
    title?: string | null;
    props?: Record<string, unknown> | null;
  }[],
): { label: string; href: string }[] {
  const present = new Set(
    sectionTypes.filter((type) => _CONTENT_TYPES.has(type)),
  );
  const links: { label: string; href: string }[] = [];
  const seen = new Set<string>();

  const push = (label: string, typeOrId: string) => {
    const raw = typeOrId.replace(/^#/, "");
    const type = (raw.split("_")[0] || raw) as SectionType;
    const trimmed = label.trim() || type;
    let href: string;
    if (sections?.length) {
      const resolved = hrefForSectionTarget(sections, raw, trimmed);
      if (!resolved) return;
      href = resolved;
    } else {
      if (!present.has(type)) return;
      href = raw.includes("_") ? `#${raw}` : `#${type}_01`;
    }
    const key = `${trimmed.toLowerCase()}|${href}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({ label: trimmed, href });
  };

  const source =
    preferred?.length ? preferred : DEFAULT_NAV_LINKS;

  for (const item of source) {
    if (item.mode === "scroll") {
      push(item.label, "hero");
      continue;
    }
    const raw = item.target.replace(/^#/, "");
    const type = raw.split("_")[0];
    const typePresent = sections?.length
      ? sections.some((section) => section.type === type || section.id === raw)
      : Boolean(type && present.has(type as SectionType));
    if (typePresent) {
      push(item.label, raw.includes("_") ? raw : type);
    } else if (sections?.length && hrefForSectionTarget(sections, raw, item.label)) {
      // Label still matches another named page (Wines → about_02) even if
      // the stored type (services) is gone.
      push(item.label, raw);
    } else if (present.has("hero")) {
      // Missing destination → keep the button, scroll to main front.
      push(item.label, "hero");
    }
  }

  if (links.length === 0 && present.has("hero")) {
    push(AUTO_NAV_LABELS.hero ?? "Home", "hero");
  }
  return links;
}

/** Convert stored `{ label, href }` links back into editable wizard links. */
export function editableNavLinksFromHrefLinks(
  links: { label?: string; href?: string }[] | null | undefined,
): EditableNavLink[] {
  if (!Array.isArray(links) || links.length === 0) {
    return [...DEFAULT_NAV_LINKS];
  }
  return links.map((item) =>
    editableNavFromHref(String(item.label || "Link"), String(item.href || "#hero_01")),
  );
}

/** True when the in-memory wizard list is still the starter Home-only default. */
export function isHomeOnlyDefaultNav(
  links: EditableNavLink[] | null | undefined,
): boolean {
  if (!links?.length) return true;
  if (links.length !== 1) return false;
  const item = links[0];
  const target = item.target.replace(/^#/, "");
  const homeTarget = target === "hero" || target === "hero_01";
  return (
    item.mode === "scroll" &&
    homeTarget &&
    item.label.trim().toLowerCase() === "home"
  );
}

function hrefLinksLookHomeOnly(
  links: { label?: string; href?: string }[] | null | undefined,
): boolean {
  if (!Array.isArray(links) || links.length === 0) return true;
  if (links.length !== 1) return false;
  const href = String(links[0]?.href || "").replace(/^#/, "");
  return (
    String(links[0]?.label || "").trim().toLowerCase() === "home" &&
    (href === "hero" || href === "hero_01")
  );
}

/** Minimal placeholder when a nav “page” destination is missing from an existing draft. */
export function stubSectionForType(
  type: SectionType,
  businessName = "Our business",
): SiteSection {
  switch (type) {
    case "about":
      return {
        id: "about_01",
        type: "about",
        variant: "image-right",
        props: {
          heading: "Our Story",
          body: `Welcome to ${businessName}.`,
        },
      };
    case "services":
      return {
        id: "services_01",
        type: "services",
        variant: "cards",
        props: {
          heading: "What we offer",
          items: [{ name: "Featured", description: "Tell visitors what you do." }],
        },
      };
    case "contact":
      return {
        id: "contact_01",
        type: "contact",
        variant: "simple",
        props: {
          heading: "Visit",
        },
      };
    case "gallery":
      return {
        id: "gallery_01",
        type: "gallery",
        variant: "grid",
        props: { heading: "Gallery" },
      };
    case "pricing":
      return {
        id: "pricing_01",
        type: "pricing",
        variant: "cards",
        props: {
          heading: "Pricing",
          items: [{ name: "Standard", price: "—", description: "" }],
        },
      };
    case "testimonials":
      return {
        id: "testimonials_01",
        type: "testimonials",
        variant: "cards",
        props: {
          heading: "Reviews",
          items: [{ quote: "A kind word from a guest.", name: "Guest" }],
        },
      };
    case "cta":
      return {
        id: "cta_01",
        type: "cta",
        variant: "simple",
        props: {
          heading: "Ready when you are",
          ctaLabel: "Visit",
          ctaHref: "#contact_01",
        },
      };
    case "hero":
      return {
        id: "hero_01",
        type: "hero",
        variant: "fullscreen-image",
        props: {
          headline: businessName,
          subheadline: "Come see us.",
        },
      };
    case "navbar":
      return {
        id: "navbar_01",
        type: "navbar",
        variant: "transparent-overlay",
        props: { brandName: businessName, links: [] },
      };
    case "footer":
      return {
        id: "footer_01",
        type: "footer",
        variant: "mega-columns",
        props: {
          brandName: businessName,
          tagline: "Visit us",
          copyright: `© ${businessName}`,
          sectionHeight: 1,
        },
      };
    default: {
      const exhaustive: never = type;
      throw new Error(`No stub for section type: ${String(exhaustive)}`);
    }
  }
}

/**
 * Apply owner navbar link edits onto an existing WebsiteConfig without rebuilding
 * the whole skeleton (preserves polished hero/about/media/copy).
 */
export function applyNavLinksToExistingConfig(
  config: WebsiteConfig,
  links: EditableNavLink[],
  options?: {
    brandName?: string;
    navbarVariant?: string;
    ctaLabel?: string;
    ctaHref?: string;
  },
): WebsiteConfig {
  const brandName = options?.brandName?.trim() || undefined;
  // Never auto-create Contact/Offer/Story from the menu — owners use + Section.
  let sections = config.sections.slice();

  sections = sections.map((section) => {
    if (section.type !== "navbar") return section;
    const nextLinks = links.map((link) => ({
      label: link.label.trim() || "Link",
      href: hrefFromNavLink(link),
    }));
    return {
      ...section,
      variant: (options?.navbarVariant as typeof section.variant) || section.variant,
      props: {
        ...section.props,
        ...(brandName ? { brandName } : {}),
        links: nextLinks,
        ...(options?.ctaLabel !== undefined
          ? { ctaLabel: options.ctaLabel }
          : {}),
        ...(options?.ctaHref !== undefined ? { ctaHref: options.ctaHref } : {}),
      },
    };
  });

  // Do not reorder sections here — owners pick "place after" and ↑↓ themselves.
  return withWorkingScrollNav({ ...config, sections }, links);
}

/**
 * Rewrite navbar (+ hero CTA) so every control scrolls to a section that exists.
 * Invented AI destinations that go nowhere are remapped or dropped.
 */
export function withWorkingScrollNav<T extends { sections: readonly { id: string; type: string; props: object }[] }>(
  config: T,
  preferred?: EditableNavLink[] | null,
): T {
  const types = config.sections.map((section) => section.type as SectionType);
  const present = new Set(types.filter((type) => _CONTENT_TYPES.has(type)));
  const anchors = config.sections.map((section) => ({
    id: section.id,
    type: section.type,
    title: "title" in section ? (section.title as string | undefined) : undefined,
    props: (section.props ?? {}) as Record<string, unknown>,
  }));

  const navbar = config.sections.find((section) => section.type === "navbar") as
    | { props?: { links?: { label?: string; href?: string }[] } }
    | undefined;
  const rawSaved = Array.isArray(navbar?.props?.links)
    ? navbar.props.links
    : [];
  const salvagedFromConfig: EditableNavLink[] = rawSaved.map((item) => {
    const label = String(item.label || "Link");
    const href = String(item.href || "");
    const resolved = resolveSectionId(anchors, href, label);
    if (resolved) {
      const type = resolved.split("_")[0] || "hero";
      if (type === "hero") {
        return { label, mode: "scroll" as const, target: "hero" };
      }
      return { label, mode: "page" as const, target: resolved };
    }
    const fromHref = _sectionTypeFromHref(href);
    const fromHrefOk =
      fromHref && present.has(fromHref as SectionType)
        ? (fromHref as SectionType)
        : null;
    const guessed = fromHrefOk || guessSectionFromNavLabel(label);
    if (guessed && present.has(guessed) && guessed !== "hero") {
      const id = resolveSectionId(anchors, guessed, label);
      return {
        label,
        mode: "page" as const,
        target: id ?? guessed,
      };
    }
    return { label, mode: "scroll" as const, target: "hero" };
  });

  let preferredLinks = preferred ?? null;
  // Stale wizard default (Home only) must not wipe Wines / Our Story / etc.
  // that are already stored on the navbar.
  if (
    (!preferredLinks?.length || isHomeOnlyDefaultNav(preferredLinks)) &&
    salvagedFromConfig.length > 0 &&
    !hrefLinksLookHomeOnly(rawSaved)
  ) {
    preferredLinks = salvagedFromConfig;
  } else if (!preferredLinks?.length && salvagedFromConfig.length) {
    preferredLinks = salvagedFromConfig;
  }

  const links = scrollNavbarLinksForConfig(types, preferredLinks, anchors);
  const contactHref = present.has("contact") ? "#contact_01" : null;
  const fallbackHref =
    links.find((link) => link.href === "#contact_01")?.href ??
    contactHref ??
    links[0]?.href ??
    "#hero_01";

  const sections = config.sections.map((section) => {
    if (section.type === "navbar") {
      const props: Record<string, unknown> = {
        ...(section.props as Record<string, unknown>),
      };
      const resolvedCta = hrefForSectionTarget(
        anchors,
        String(props.ctaHref || ""),
        String(props.ctaLabel || ""),
      );
      if (!resolvedCta) {
        props.ctaHref = fallbackHref;
        props.ctaLabel = String(props.ctaLabel || "Visit");
      } else {
        props.ctaHref = resolvedCta;
      }
      // Keep the solid right-side button independent of menu links.
      // Owners can have a "Visit" page *and* a "Visit" button pointing elsewhere.
      props.links = links;
      return { ...section, props };
    }
    if (section.type === "hero") {
      const props: Record<string, unknown> = {
        ...(section.props as Record<string, unknown>),
      };
      const heroCta = hrefForSectionTarget(
        anchors,
        String(props.ctaHref || ""),
        String(props.ctaLabel || ""),
      );
      props.ctaHref = heroCta ?? fallbackHref;
      return { ...section, props };
    }
    return section;
  });

  return { ...config, sections } as T;
}
