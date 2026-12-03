import { slotVariantsForSection } from "@/lib/templates/site-templates";
import {
  ABOUT_VARIANTS,
  CONTACT_VARIANTS,
  CTA_VARIANTS,
  FOOTER_VARIANTS,
  GALLERY_VARIANTS,
  HERO_VARIANTS,
  NAVBAR_VARIANTS,
  PRICING_VARIANTS,
  SERVICES_VARIANTS,
  TESTIMONIALS_VARIANTS,
  type SectionType,
  type SiteSection,
  type WebsiteConfig,
} from "@/lib/types/website-config";

/** Full catalog variants (stable IDs only). */
export const VARIANTS_BY_TYPE: Record<SectionType, readonly string[]> = {
  navbar: NAVBAR_VARIANTS,
  hero: HERO_VARIANTS,
  about: ABOUT_VARIANTS,
  services: SERVICES_VARIANTS,
  pricing: PRICING_VARIANTS,
  gallery: GALLERY_VARIANTS,
  testimonials: TESTIMONIALS_VARIANTS,
  cta: CTA_VARIANTS,
  contact: CONTACT_VARIANTS,
  footer: FOOTER_VARIANTS,
};

/** Editor variants — restricted to the active site template when present. */
export function variantsForSection(
  sectionType: SectionType,
  templateId?: string | null,
): readonly string[] {
  return slotVariantsForSection(
    templateId,
    sectionType,
    VARIANTS_BY_TYPE[sectionType],
  );
}

/** Section types where assigning mediaIds is useful in the editor. */
export const MEDIA_SECTION_TYPES = new Set<SectionType>([
  "hero",
  "about",
  "services",
  "gallery",
  "cta",
  "contact",
]);

/** Core chrome — owners add/remove the rest in studio. */
export const PROTECTED_SECTION_TYPES = new Set<SectionType>([
  "navbar",
  "hero",
  "footer",
]);

export function replaceSectionInConfig(
  config: WebsiteConfig,
  nextSection: SiteSection,
): WebsiteConfig {
  const index = config.sections.findIndex((section) => section.id === nextSection.id);
  if (index < 0) {
    throw new Error(`Section “${nextSection.id}” was not found.`);
  }

  const sections = config.sections.slice();
  const previous = sections[index];
  if (previous.type !== nextSection.type) {
    throw new Error("Section type cannot change during edit.");
  }

  sections[index] = nextSection;
  return { ...config, sections };
}

/**
 * Replace a section by previous id, allowing type/id rewrites (e.g. legacy
 * blank services → custom about fullscreen). Rewires navbar hrefs.
 */
export function rewriteSectionInConfig(
  config: WebsiteConfig,
  previousId: string,
  nextSection: SiteSection,
): WebsiteConfig {
  const index = config.sections.findIndex((section) => section.id === previousId);
  if (index < 0) {
    throw new Error(`Section “${previousId}” was not found.`);
  }

  const previous = config.sections[index];
  const sections = config.sections.map((section, i) => {
    if (i === index) return nextSection;
    if (section.type !== "navbar") return section;
    if (previous.id === nextSection.id && previous.type === nextSection.type) {
      return section;
    }
    const props = section.props;
    const oldHref = `#${previous.id}`;
    const oldTypeHref = `#${previous.type}_01`;
    const newHref = `#${nextSection.id}`;
    const rewrite = (href: string) =>
      href === oldHref || href === oldTypeHref ? newHref : href;
    return {
      ...section,
      props: {
        ...props,
        links: (props.links ?? []).map((link) => ({
          ...link,
          href: rewrite(String(link.href || "")),
        })),
        ctaHref: rewrite(String(props.ctaHref || "")),
      },
    };
  });

  return { ...config, sections };
}

/** Next free catalog id for a section type (`about_01`, `about_02`, …). */
export function nextSectionId(
  type: SectionType,
  sections: readonly { id: string }[],
): string {
  let n = 1;
  while (
    sections.some(
      (section) => section.id === `${type}_${String(n).padStart(2, "0")}`,
    )
  ) {
    n += 1;
  }
  return `${type}_${String(n).padStart(2, "0")}`;
}

/**
 * Insert `section` immediately after `afterId`. Footer always stays last.
 * Pass afterId of the hero (or omit) to place it under the main front.
 */
export function insertSectionAfter(
  config: WebsiteConfig,
  section: SiteSection,
  afterId?: string | null,
): WebsiteConfig {
  const without = config.sections.filter((item) => item.id !== section.id);
  const footerIndex = without.findIndex((item) => item.type === "footer");
  let at = afterId ? without.findIndex((item) => item.id === afterId) : -1;
  if (at < 0) {
    at = footerIndex >= 0 ? footerIndex - 1 : without.length - 1;
  }
  if (footerIndex >= 0 && at >= footerIndex) {
    at = footerIndex - 1;
  }
  if (at < -1) at = -1;
  const sections = without.slice();
  sections.splice(at + 1, 0, section);
  return { ...config, sections };
}

/**
 * Swap a content section one slot toward the top (−1) or bottom (+1).
 * Navbar, hero, and footer stay pinned.
 */
export function moveSection(
  config: WebsiteConfig,
  sectionId: string,
  direction: -1 | 1,
): WebsiteConfig {
  const sections = config.sections.slice();
  const index = sections.findIndex((item) => item.id === sectionId);
  if (index < 0) return config;
  const current = sections[index];
  if (!current || PROTECTED_SECTION_TYPES.has(current.type)) return config;
  const nextIndex = index + direction;
  const neighbor = sections[nextIndex];
  if (!neighbor || PROTECTED_SECTION_TYPES.has(neighbor.type)) return config;
  sections[index] = neighbor;
  sections[nextIndex] = current;
  return { ...config, sections };
}

/**
 * Remove one section by id. Navbar / hero / footer cannot be deleted.
 * Also drops navbar text links that pointed at the removed section.
 */
export function removeSectionFromConfig(
  config: WebsiteConfig,
  sectionId: string,
): WebsiteConfig {
  const target = config.sections.find((section) => section.id === sectionId);
  if (!target) {
    throw new Error(`Section “${sectionId}” was not found.`);
  }
  if (PROTECTED_SECTION_TYPES.has(target.type)) {
    throw new Error(
      `The ${target.type} section can’t be deleted — it’s part of the site chrome.`,
    );
  }

  const sections: SiteSection[] = config.sections
    .filter((section) => section.id !== sectionId)
    .map((section) => {
      if (section.type !== "navbar") return section;
      const props = section.props;
      const links = (props.links ?? [])
        .filter((link) => {
          const href = String(link.href || "");
          return href !== `#${target.id}`;
        })
        .map((link) => ({
          label: String(link.label || "Link"),
          href: String(link.href || "#hero_01"),
        }));
      const ctaHref = String(props.ctaHref || "");
      return {
        ...section,
        props: {
          ...props,
          links,
          ...(ctaHref === `#${target.id}`
            ? { ctaHref: "#hero_01", ctaLabel: props.ctaLabel || "Home" }
            : {}),
        },
      };
    });

  return { ...config, sections };
}

export function toggleMediaId(
  mediaIds: string[] | undefined,
  mediaId: string,
  options: { multi: boolean },
): string[] {
  const current = mediaIds ?? [];
  if (current.includes(mediaId)) {
    return current.filter((id) => id !== mediaId);
  }
  if (!options.multi) {
    return [mediaId];
  }
  return [...current, mediaId];
}

export function sectionLabel(section: SiteSection): string {
  return `${section.type} · ${section.id}`;
}

/** Studio / menu display name — prefers owner title over catalog type labels. */
export function sectionDisplayName(
  section: SiteSection,
  fallback?: string,
): string {
  const titled = section.title?.trim();
  if (titled) return titled;
  if (fallback?.trim()) return fallback.trim();
  return section.type;
}
