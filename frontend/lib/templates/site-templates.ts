import type { DesignStyle, SectionType } from "@/lib/types/website-config";

/**
 * Business-category site systems + Essential (limited media).
 * v3 recipes prefer full-bleed centered heroes + overlay nav on visual templates.
 * Roadmap family names and older abstract IDs resolve via aliases.
 */
export const SITE_TEMPLATE_IDS = [
  "auto-detail",
  "cafe-hospitality",
  "beauty-care",
  "home-trades",
  "fitness-wellness",
  "professional-services",
  "essential",
] as const;

export type SiteTemplateId = (typeof SITE_TEMPLATE_IDS)[number];

/** Current recipe schema version for newly generated sites. */
export const CURRENT_TEMPLATE_VERSION = 3;

const LEGACY_TEMPLATE_ALIASES: Record<string, SiteTemplateId> = {
  "noir-cinematic": "auto-detail",
  "atelier-editorial": "beauty-care",
  "quiet-minimal": "cafe-hospitality",
  "clear-professional": "professional-services",
  // Roadmap family names → current recipe IDs (keep saved configs stable).
  momentum: "auto-detail",
  "sunday-table": "cafe-hospitality",
  heritage: "cafe-hospitality",
  "form-finish": "beauty-care",
  "form-and-finish": "beauty-care",
  groundwork: "home-trades",
  fieldstone: "professional-services",
};

export interface SiteTemplateSectionRecipe {
  type: SectionType;
  /** Default variant forced on generate/normalize. */
  variant: string;
  /** Optional sub-designs still on-brand for this template. */
  slotVariants?: readonly string[];
  optional?: boolean;
  minImages?: number;
  /** Prefer this variant when at least one video is available. */
  preferVideoVariant?: string;
  fallbackVariant?: string;
}

export interface SiteTemplate {
  id: SiteTemplateId;
  label: string;
  /** Business category label shown in the wizard. */
  category: string;
  blurb: string;
  style: DesignStyle;
  /** Recipe version shipped with this registry entry. */
  version: number;
  swatch: string;
  accent: string;
  sections: readonly SiteTemplateSectionRecipe[];
}

export const SITE_TEMPLATES: readonly SiteTemplate[] = [
  {
    id: "auto-detail",
    label: "Auto & Detailing",
    category: "Auto / service shop",
    blurb:
      "Full-bleed hero over the shop photo, overlay nav, feature-grid services, and banner CTA.",
    style: "luxury",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #0c0c0c 0%, #1a1a1a 50%, #c4a579 150%)",
    accent: "#c4a579",
    sections: [
      {
        type: "navbar",
        variant: "transparent-overlay",
        slotVariants: ["transparent-overlay", "floating-pill"],
      },
      {
        type: "hero",
        variant: "fullscreen-image",
        preferVideoVariant: "video-background",
        slotVariants: [
          "fullscreen-image",
          "luxury-centered",
          "video-background",
          "split-right",
          "centered",
        ],
        minImages: 1,
        fallbackVariant: "centered",
      },
      {
        type: "about",
        variant: "fullscreen-image",
        slotVariants: [
          "fullscreen-image",
          "image-right",
          "image-left",
          "text-only",
        ],
        minImages: 2,
        fallbackVariant: "image-right",
        optional: true,
      },
      {
        type: "services",
        variant: "photo-cards",
        slotVariants: ["photo-cards", "icon-grid", "cards", "list"],
        minImages: 1,
        fallbackVariant: "icon-grid",
        optional: true,
      },
      {
        type: "gallery",
        variant: "featured",
        slotVariants: ["featured", "grid", "hover-captions"],
        optional: true,
        minImages: 2,
        fallbackVariant: "grid",
      },
      {
        type: "testimonials",
        variant: "featured-quote",
        slotVariants: ["featured-quote", "cards"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "split",
        slotVariants: ["split", "map-right", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "mega-columns",
        slotVariants: ["mega-columns", "minimal-inline", "basic"],
      },
    ],
  },
  {
    id: "cafe-hospitality",
    label: "Cafe & Food",
    category: "Cafe / restaurant",
    blurb:
      "Full-bleed hospitality hero, overlay nav, menu-style services, soft gallery, and banner CTA.",
    style: "minimal",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #faf8f4 0%, #e8e4dc 45%, #957257 140%)",
    accent: "#957257",
    sections: [
      {
        type: "navbar",
        variant: "transparent-overlay",
        slotVariants: ["transparent-overlay", "floating-pill", "minimal-center"],
      },
      {
        type: "hero",
        variant: "fullscreen-image",
        preferVideoVariant: "video-background",
        slotVariants: [
          "fullscreen-image",
          "video-background",
          "split-left",
          "typographic-only",
        ],
        minImages: 1,
        fallbackVariant: "typographic-only",
      },
      {
        type: "about",
        variant: "fullscreen-image",
        slotVariants: [
          "fullscreen-image",
          "image-right",
          "image-left",
          "text-only",
        ],
        minImages: 2,
        fallbackVariant: "image-right",
        optional: true,
      },
      {
        type: "services",
        variant: "photo-cards",
        slotVariants: ["photo-cards", "list", "cards", "icon-grid"],
        minImages: 1,
        fallbackVariant: "list",
        optional: true,
      },
      {
        type: "gallery",
        variant: "grid",
        slotVariants: ["grid", "masonry", "featured"],
        optional: true,
        minImages: 2,
        fallbackVariant: "grid",
      },
      {
        type: "testimonials",
        variant: "cards",
        slotVariants: ["cards", "featured-quote"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "split",
        slotVariants: ["split", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "mega-columns",
        slotVariants: ["mega-columns", "minimal-inline", "basic"],
      },
    ],
  },
  {
    id: "beauty-care",
    label: "Beauty & Care",
    category: "Barber / salon / spa",
    blurb:
      "Full-bleed salon hero, overlay nav, service cards, tier pricing, and lookbook gallery.",
    style: "luxury",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #1c1917 0%, #44403c 40%, #d4a5a5 145%)",
    accent: "#d4a5a5",
    sections: [
      {
        type: "navbar",
        variant: "transparent-overlay",
        slotVariants: ["transparent-overlay", "floating-pill", "minimal-center"],
      },
      {
        type: "hero",
        variant: "fullscreen-image",
        preferVideoVariant: "video-background",
        slotVariants: [
          "fullscreen-image",
          "luxury-centered",
          "video-background",
          "split-left",
          "centered",
        ],
        minImages: 1,
        fallbackVariant: "centered",
      },
      {
        type: "about",
        variant: "fullscreen-image",
        slotVariants: [
          "fullscreen-image",
          "image-right",
          "founder-portrait",
          "text-only",
        ],
        minImages: 2,
        fallbackVariant: "image-right",
        optional: true,
      },
      {
        type: "services",
        variant: "photo-cards",
        slotVariants: ["photo-cards", "cards", "icon-grid", "list"],
        minImages: 1,
        fallbackVariant: "cards",
        optional: true,
      },
      {
        type: "pricing",
        variant: "cards",
        slotVariants: ["cards", "simple-list"],
        optional: true,
      },
      {
        type: "gallery",
        variant: "grid",
        slotVariants: ["grid", "featured", "masonry"],
        optional: true,
        minImages: 2,
        fallbackVariant: "grid",
      },
      {
        type: "testimonials",
        variant: "featured-quote",
        slotVariants: ["featured-quote", "cards"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "split",
        slotVariants: ["split", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "mega-columns",
        slotVariants: ["mega-columns", "minimal-inline"],
      },
    ],
  },
  {
    id: "home-trades",
    label: "Home & Trades",
    category: "Plumber / HVAC / cleaning",
    blurb:
      "Trust-first HyperUI layout — split hero, icon services, pricing cards, map contact, and mega footer.",
    style: "modern",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #f8fafc 0%, #e2e8f0 45%, #d97706 140%)",
    accent: "#d97706",
    sections: [
      {
        type: "navbar",
        variant: "split-logo",
        slotVariants: ["split-logo", "minimal-center"],
      },
      {
        type: "hero",
        variant: "split-right",
        preferVideoVariant: "video-background",
        slotVariants: ["video-background", "split-right", "split-left", "centered"],
        minImages: 1,
        fallbackVariant: "centered",
      },
      {
        type: "about",
        variant: "image-left",
        slotVariants: ["image-left", "image-right", "text-only"],
        optional: true,
      },
      {
        type: "services",
        variant: "icon-grid",
        slotVariants: ["icon-grid", "cards", "list"],
        optional: true,
      },
      {
        type: "pricing",
        variant: "cards",
        slotVariants: ["cards", "simple-list"],
        optional: true,
      },
      {
        type: "gallery",
        variant: "grid",
        slotVariants: ["grid", "featured", "masonry"],
        optional: true,
        minImages: 2,
        fallbackVariant: "grid",
      },
      {
        type: "testimonials",
        variant: "cards",
        slotVariants: ["cards", "featured-quote"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "map-right",
        slotVariants: ["map-right", "split", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "mega-columns",
        slotVariants: ["mega-columns", "basic"],
      },
    ],
  },
  {
    id: "fitness-wellness",
    label: "Fitness & Wellness",
    category: "Gym / yoga / training",
    blurb:
      "Full-bleed gym hero, overlay nav, photo services, pricing cards, and featured gallery.",
    style: "modern",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #0f172a 0%, #1e293b 45%, #f97316 145%)",
    accent: "#f97316",
    sections: [
      {
        type: "navbar",
        variant: "transparent-overlay",
        slotVariants: ["transparent-overlay", "floating-pill"],
      },
      {
        type: "hero",
        variant: "fullscreen-image",
        preferVideoVariant: "video-background",
        slotVariants: [
          "fullscreen-image",
          "video-background",
          "split-right",
          "centered",
        ],
        minImages: 1,
        fallbackVariant: "centered",
      },
      {
        type: "about",
        variant: "fullscreen-image",
        slotVariants: [
          "fullscreen-image",
          "image-left",
          "image-right",
          "text-only",
        ],
        minImages: 2,
        fallbackVariant: "image-left",
        optional: true,
      },
      {
        type: "services",
        variant: "photo-cards",
        slotVariants: ["photo-cards", "icon-grid", "cards", "list"],
        minImages: 1,
        fallbackVariant: "icon-grid",
        optional: true,
      },
      {
        type: "pricing",
        variant: "cards",
        slotVariants: ["cards", "simple-list"],
        optional: true,
      },
      {
        type: "gallery",
        variant: "featured",
        slotVariants: ["featured", "grid", "masonry"],
        optional: true,
        minImages: 2,
        fallbackVariant: "grid",
      },
      {
        type: "testimonials",
        variant: "cards",
        slotVariants: ["cards", "featured-quote"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "split",
        slotVariants: ["split", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "mega-columns",
        slotVariants: ["mega-columns", "minimal-inline"],
      },
    ],
  },
  {
    id: "professional-services",
    label: "Professional Services",
    category: "Law / realty / consulting",
    blurb:
      "Clean HyperUI credibility layout — split hero, icon services, pricing cards, map contact, mega footer.",
    style: "professional",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #f1f5f9 0%, #cbd5e1 40%, #0f766e 140%)",
    accent: "#0f766e",
    sections: [
      {
        type: "navbar",
        variant: "split-logo",
        slotVariants: ["split-logo", "minimal-center"],
      },
      {
        type: "hero",
        variant: "split-left",
        preferVideoVariant: "video-background",
        slotVariants: ["video-background", "split-left", "split-right", "centered"],
        minImages: 1,
        fallbackVariant: "centered",
      },
      {
        type: "about",
        variant: "image-right",
        slotVariants: ["image-right", "text-only", "founder-portrait"],
        optional: true,
      },
      {
        type: "services",
        variant: "icon-grid",
        slotVariants: ["icon-grid", "cards", "list"],
        optional: true,
      },
      {
        type: "pricing",
        variant: "cards",
        slotVariants: ["cards", "simple-list"],
        optional: true,
      },
      {
        type: "testimonials",
        variant: "featured-quote",
        slotVariants: ["featured-quote", "cards"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "map-right",
        slotVariants: ["map-right", "split", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "mega-columns",
        slotVariants: ["mega-columns", "basic"],
      },
    ],
  },

  {
    id: "essential",
    label: "Essential",
    category: "Limited media / simple",
    blurb:
      "Typography-first HyperUI layout for few photos — clear about, card services, banner CTA, and contact.",
    style: "minimal",
    version: CURRENT_TEMPLATE_VERSION,
    swatch: "linear-gradient(145deg, #ffffff 0%, #f1f5f9 55%, #64748b 140%)",
    accent: "#334155",
    sections: [
      {
        type: "navbar",
        variant: "minimal-center",
        slotVariants: ["minimal-center", "floating-pill"],
      },
      {
        type: "hero",
        variant: "typographic-only",
        preferVideoVariant: "video-background",
        slotVariants: ["typographic-only", "centered", "video-background"],
        minImages: 0,
        fallbackVariant: "typographic-only",
      },
      {
        type: "about",
        variant: "text-only",
        slotVariants: ["text-only", "image-right"],
        optional: true,
      },
      {
        type: "services",
        variant: "cards",
        slotVariants: ["cards", "list", "icon-grid"],
        optional: true,
      },
      {
        type: "cta",
        variant: "banner",
        slotVariants: ["banner", "simple"],
        optional: true,
      },
      {
        type: "contact",
        variant: "split",
        slotVariants: ["split", "simple"],
        optional: true,
      },
      {
        type: "footer",
        variant: "minimal-inline",
        slotVariants: ["minimal-inline", "basic"],
      },
    ],
  },
];

export function isSiteTemplateId(value: string | null | undefined): value is SiteTemplateId {
  if (!value) return false;
  if ((SITE_TEMPLATE_IDS as readonly string[]).includes(value)) return true;
  return value in LEGACY_TEMPLATE_ALIASES;
}

export function resolveSiteTemplateId(
  value: string | null | undefined,
): SiteTemplateId {
  if (value && (SITE_TEMPLATE_IDS as readonly string[]).includes(value)) {
    return value as SiteTemplateId;
  }
  if (value && LEGACY_TEMPLATE_ALIASES[value]) {
    return LEGACY_TEMPLATE_ALIASES[value];
  }
  return "auto-detail";
}

export function getSiteTemplate(id: string | null | undefined): SiteTemplate | undefined {
  const resolved = resolveSiteTemplateId(id);
  return SITE_TEMPLATES.find((template) => template.id === resolved);
}

export function defaultTemplateForStyle(style: DesignStyle): SiteTemplate {
  switch (style) {
    case "minimal":
    case "playful":
      return SITE_TEMPLATES.find((t) => t.id === "cafe-hospitality")!;
    case "professional":
      return SITE_TEMPLATES.find((t) => t.id === "professional-services")!;
    case "modern":
      return SITE_TEMPLATES.find((t) => t.id === "home-trades")!;
    case "luxury":
      return SITE_TEMPLATES.find((t) => t.id === "beauty-care")!;
    default:
      return SITE_TEMPLATES.find((t) => t.id === "auto-detail")!;
  }
}

/** Wizard always offers all business categories. */
export function templatesForStyle(_style: DesignStyle): SiteTemplate[] {
  return [...SITE_TEMPLATES];
}

export function slotVariantsForSection(
  templateId: string | null | undefined,
  sectionType: SectionType,
  catalogVariants: readonly string[],
): readonly string[] {
  const template = getSiteTemplate(templateId);
  if (!template) return catalogVariants;
  const recipe = template.sections.find((section) => section.type === sectionType);
  if (!recipe) return catalogVariants;
  const slots = recipe.slotVariants?.length ? recipe.slotVariants : [recipe.variant];
  const allowed = slots.filter((variant) => catalogVariants.includes(variant));
  return allowed.length ? allowed : catalogVariants;
}

export function resolveRecipeVariant(
  recipe: SiteTemplateSectionRecipe,
  imageCount: number,
  videoCount = 0,
): string {
  if (
    recipe.preferVideoVariant &&
    videoCount > 0 &&
    (!recipe.slotVariants ||
      recipe.slotVariants.includes(recipe.preferVideoVariant))
  ) {
    return recipe.preferVideoVariant;
  }
  if (
    typeof recipe.minImages === "number" &&
    recipe.fallbackVariant &&
    imageCount < recipe.minImages &&
    videoCount === 0
  ) {
    return recipe.fallbackVariant;
  }
  if (recipe.variant === "photo-triptych" && imageCount < 2) {
    return recipe.fallbackVariant ?? "centered";
  }
  return recipe.variant;
}
