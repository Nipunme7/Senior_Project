import type { DesignStyle, SectionType } from "@/lib/types/website-config";
import { SECTION_TYPES } from "@/lib/types/website-config";

export interface InspirationOption {
  id: string;
  title: string;
  blurb: string;
  style: DesignStyle;
  hint: string;
  /** CSS gradient for style swatch (no tenant photos). */
  swatch: string;
  accent: string;
}

export interface SectionOption {
  type: SectionType;
  label: string;
  description: string;
  required?: boolean;
}

/** Style directions — abstract swatches, not business photos. */
export const INSPIRATION_OPTIONS: InspirationOption[] = [
  {
    id: "luxury",
    title: "Luxury",
    blurb: "Dark, refined, premium",
    style: "luxury",
    hint: "Dark backgrounds, gold accents, spare copy — like a high-end local shop.",
    swatch: "linear-gradient(145deg, #111111 0%, #2a2a2a 55%, #c9a45c 160%)",
    accent: "#92400e",
  },
  {
    id: "minimal",
    title: "Minimal",
    blurb: "Airy, calm, editorial",
    style: "minimal",
    hint: "Light neutrals, lots of space, short understated lines.",
    swatch: "linear-gradient(145deg, #f8f7f4 0%, #e8e4dc 50%, #9a9488 140%)",
    accent: "#44403c",
  },
  {
    id: "professional",
    title: "Professional",
    blurb: "Trustworthy, clear, local",
    style: "professional",
    hint: "Straightforward local-business layout: clear sections, plain trustworthy tone.",
    swatch: "linear-gradient(145deg, #0f172a 0%, #1e3a5f 55%, #94a3b8 140%)",
    accent: "#1e3a5f",
  },
  {
    id: "modern",
    title: "Modern",
    blurb: "Bold, simple, product-first",
    style: "modern",
    hint: "Clean modern shop: strong headings, short lines, no fluff.",
    swatch: "linear-gradient(145deg, #0f766e 0%, #134e4a 45%, #99f6e4 150%)",
    accent: "#0f766e",
  },
];

export const SECTION_OPTIONS: SectionOption[] = [
  {
    type: "navbar",
    label: "Navbar",
    description: "Top navigation with brand and links",
  },
  {
    type: "hero",
    label: "Hero",
    description: "Full-width opening with headline and CTA",
    required: true,
  },
  {
    type: "about",
    label: "About",
    description: "Your story and what makes you different",
  },
  {
    type: "services",
    label: "Services",
    description: "List of offerings with short descriptions",
  },
  {
    type: "pricing",
    label: "Pricing",
    description: "Packages or menu-style prices",
  },
  {
    type: "gallery",
    label: "Gallery",
    description: "Photo grid of your work or space",
  },
  {
    type: "testimonials",
    label: "Testimonials",
    description: "Customer quotes and social proof",
  },
  {
    type: "cta",
    label: "Call to action",
    description: "Strong mid-page push to book or visit",
  },
  {
    type: "contact",
    label: "Contact",
    description: "Address, phone, hours, and map area",
  },
  {
    type: "footer",
    label: "Footer",
    description: "Location, phone, hours, social, and copyright — add only if you want it",
  },
];

/** Default = story prototype arc (front → offer → about → visit). */
export const DEFAULT_SECTION_TYPES: SectionType[] = [
  "navbar",
  "hero",
  "services",
  "about",
  "contact",
];

export type BrandColorCount = 1 | 2 | 3;

/** Starter swatches when the owner bumps count up — freely overridable. */
export const DEFAULT_BRAND_COLORS = ["#171615", "#F4EFE7", "#C4A579"] as const;

export type StylePaletteId =
  | "noirChampagne"
  | "atelierIvory"
  | "heritageForest"
  | "wineParchment"
  | "boardroomNavy"
  | "graphiteSilver"
  | "olivePaper"
  | "executiveTeal"
  | "inkOnBone"
  | "fogStudio"
  | "warmAsh"
  | "monochromeEditorial"
  | "irisStudio"
  | "cobaltStudio"
  | "digitalMint"
  | "terracottaFuture";

export interface StyleColorPalette {
  id: StylePaletteId;
  style: DesignStyle;
  label: string;
  /** [background, ink/text, accent] */
  colors: [string, string, string];
}

/**
 * Curated 3-color templates per design style.
 * Applied on generate unless the owner chooses custom colors.
 */
export const STYLE_COLOR_PALETTES: StyleColorPalette[] = [
  {
    id: "noirChampagne",
    style: "luxury",
    label: "Noir champagne",
    colors: ["#171615", "#F4EFE7", "#C4A579"],
  },
  {
    id: "atelierIvory",
    style: "luxury",
    label: "Atelier ivory",
    colors: ["#F5F0E7", "#25201C", "#7A5A42"],
  },
  {
    id: "heritageForest",
    style: "luxury",
    label: "Heritage forest",
    colors: ["#142D26", "#F6F1E8", "#C1A46C"],
  },
  {
    id: "wineParchment",
    style: "luxury",
    label: "Wine parchment",
    colors: ["#F5EDE7", "#4C2632", "#8E484E"],
  },
  {
    id: "boardroomNavy",
    style: "professional",
    label: "Boardroom navy",
    colors: ["#F5F7F8", "#172A3A", "#305779"],
  },
  {
    id: "graphiteSilver",
    style: "professional",
    label: "Graphite silver",
    colors: ["#222831", "#F5F3EF", "#AFC1CE"],
  },
  {
    id: "olivePaper",
    style: "professional",
    label: "Olive paper",
    colors: ["#F7F5F0", "#283B33", "#536A58"],
  },
  {
    id: "executiveTeal",
    style: "professional",
    label: "Executive teal",
    colors: ["#0E343D", "#F3F6F5", "#8BC1B2"],
  },
  {
    id: "inkOnBone",
    style: "minimal",
    label: "Ink on bone",
    colors: ["#FAF8F4", "#252421", "#796B59"],
  },
  {
    id: "fogStudio",
    style: "minimal",
    label: "Fog studio",
    colors: ["#EFF0EE", "#303536", "#5C716A"],
  },
  {
    id: "warmAsh",
    style: "minimal",
    label: "Warm ash",
    colors: ["#EAE5DF", "#352F2C", "#755845"],
  },
  {
    id: "monochromeEditorial",
    style: "minimal",
    label: "Monochrome editorial",
    colors: ["#1C1D1E", "#F5F5F1", "#A5A8AA"],
  },
  {
    id: "irisStudio",
    style: "modern",
    label: "Iris studio",
    colors: ["#14131C", "#F8F7FC", "#A998FF"],
  },
  {
    id: "cobaltStudio",
    style: "modern",
    label: "Cobalt studio",
    colors: ["#F7F9FC", "#172B4D", "#4165BD"],
  },
  {
    id: "digitalMint",
    style: "modern",
    label: "Digital mint",
    colors: ["#0D2021", "#EEF9F3", "#63C5A4"],
  },
  {
    id: "terracottaFuture",
    style: "modern",
    label: "Terracotta future",
    colors: ["#F5F1EB", "#282D2A", "#A44935"],
  },
];

export function palettesForStyle(style: DesignStyle): StyleColorPalette[] {
  const matched = STYLE_COLOR_PALETTES.filter((palette) => palette.style === style);
  return matched.length ? matched : STYLE_COLOR_PALETTES.filter((p) => p.style === "modern");
}

export function defaultPaletteForStyle(style: DesignStyle): StyleColorPalette {
  return palettesForStyle(style)[0];
}

export function getStylePaletteById(id: string): StyleColorPalette | undefined {
  return STYLE_COLOR_PALETTES.find((palette) => palette.id === id);
}

export function normalizeHexColor(value: string, fallback = "#111111"): string {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback.toLowerCase();
}

function hexLuminance(hex: string): number {
  const raw = normalizeHexColor(hex).slice(1);
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Single-color sites still need an accent for highlights/CTAs. */
export function deriveAccentColor(primary: string): string {
  return hexLuminance(primary) < 0.45 ? "#c9a45c" : "#111111";
}

export function deriveSecondaryColor(primary: string): string {
  return hexLuminance(primary) < 0.45 ? "#f4efe7" : "#171615";
}

export function normalizeBrandColors(
  count: BrandColorCount,
  colors: string[],
): string[] {
  const next: string[] = [];
  for (let i = 0; i < count; i += 1) {
    next.push(
      normalizeHexColor(
        colors[i] ?? DEFAULT_BRAND_COLORS[i] ?? "#888888",
        DEFAULT_BRAND_COLORS[i] ?? "#888888",
      ),
    );
  }
  return next;
}

/**
 * Map 1–3 owner picks onto WebsiteConfig.theme.
 * Triple (preferred): [background, ink, accent].
 */
export function themeColorsFromBrand(colors: string[]): {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
} {
  const normalized = colors.map((color, index) =>
    normalizeHexColor(color, DEFAULT_BRAND_COLORS[index] ?? "#888888"),
  );
  if (normalized.length <= 1) {
    const primaryColor = normalized[0] ?? DEFAULT_BRAND_COLORS[0];
    return {
      primaryColor,
      secondaryColor: deriveSecondaryColor(primaryColor),
      accentColor: deriveAccentColor(primaryColor),
    };
  }
  if (normalized.length === 2) {
    return {
      primaryColor: normalized[0],
      secondaryColor: deriveSecondaryColor(normalized[0]),
      accentColor: normalized[1],
    };
  }
  return {
    primaryColor: normalized[0],
    secondaryColor: normalized[1],
    accentColor: normalized[2],
  };
}

export function withThemeColors<
  T extends {
    theme: {
      style: string;
      primaryColor: string;
      secondaryColor?: string;
      accentColor: string;
      templateId?: string;
    };
  },
>(config: T, colors: string[], templateId?: string): T {
  const { primaryColor, secondaryColor, accentColor } =
    themeColorsFromBrand(colors);
  return {
    ...config,
    theme: {
      ...config.theme,
      primaryColor,
      secondaryColor,
      accentColor,
      ...(templateId ? { templateId } : {}),
    },
  };
}

export function brandColorsLabel(colors: string[]): string {
  if (colors.length === 1) {
    return `1 color · ${normalizeHexColor(colors[0])}`;
  }
  return `${colors.length} colors · ${colors.map((c) => normalizeHexColor(c)).join(" · ")}`;
}

export function isSectionType(value: string): value is SectionType {
  return (SECTION_TYPES as readonly string[]).includes(value);
}
