import type { CSSProperties } from "react";

/**
 * Approved site fonts — owners pick from this catalog only (no arbitrary CSS).
 * Each id maps to a CSS variable set on the document in app/layout.tsx.
 */

export interface SiteFontOption {
  id: string;
  label: string;
  /** CSS variable name without var(), e.g. --font-body */
  cssVar: string;
  kind: "sans" | "serif" | "display" | "script";
}

export const SITE_FONTS: readonly SiteFontOption[] = [
  { id: "source-sans", label: "Source Sans", cssVar: "--font-body", kind: "sans" },
  { id: "dm-sans", label: "DM Sans", cssVar: "--font-dm-sans", kind: "sans" },
  { id: "outfit", label: "Outfit", cssVar: "--font-outfit", kind: "sans" },
  { id: "montserrat", label: "Montserrat", cssVar: "--font-montserrat", kind: "sans" },
  { id: "josefin-sans", label: "Josefin Sans", cssVar: "--font-josefin", kind: "sans" },
  { id: "space-grotesk", label: "Space Grotesk", cssVar: "--font-space", kind: "sans" },
  { id: "fraunces", label: "Fraunces", cssVar: "--font-display", kind: "serif" },
  { id: "playfair", label: "Playfair Display", cssVar: "--font-playfair", kind: "serif" },
  { id: "lora", label: "Lora", cssVar: "--font-lora", kind: "serif" },
  { id: "merriweather", label: "Merriweather", cssVar: "--font-merriweather", kind: "serif" },
  { id: "libre-baskerville", label: "Libre Baskerville", cssVar: "--font-libre", kind: "serif" },
  { id: "cormorant", label: "Cormorant Garamond", cssVar: "--font-cormorant", kind: "serif" },
  { id: "roboto-slab", label: "Roboto Slab", cssVar: "--font-roboto-slab", kind: "display" },
  { id: "bebas", label: "Bebas Neue", cssVar: "--font-bebas", kind: "display" },
  { id: "great-vibes", label: "Great Vibes", cssVar: "--font-great-vibes", kind: "script" },
] as const;

export type SiteFontId = (typeof SITE_FONTS)[number]["id"];

const FONT_BY_ID = new Map(SITE_FONTS.map((font) => [font.id, font]));

/** Legacy hero style → catalog id. */
export function fontIdFromLegacyStyle(
  style: string | undefined | null,
): SiteFontId {
  if (style === "serif" || style === "italic") return "fraunces";
  return "source-sans";
}

export function normalizeSiteFontId(
  value: string | undefined | null,
  fallback: SiteFontId = "source-sans",
): SiteFontId {
  if (value && FONT_BY_ID.has(value)) return value as SiteFontId;
  return fallback;
}

export function siteFontFamily(fontId: string | undefined | null): string {
  const font =
    FONT_BY_ID.get(normalizeSiteFontId(fontId)) ??
    FONT_BY_ID.get("source-sans")!;
  return `var(${font.cssVar}), system-ui, sans-serif`;
}

/** Heading / title / paragraph / nav word-height sliders. 5 is the original default. */
export const TEXT_SIZE_SCALE_MAX = 60;

/** Steps 1–10 are the original range; steps above grow faster ("display" sizes). */
const TEXT_SIZE_BASE_STEPS = 10;

/**
 * `.site-rail` spans up to 64rem (1024px) and defines `container-type: inline-size`.
 * Interpolating between 22rem (~352px phone) and 64rem (1024px desktop rail)
 * guarantees:
 *   - Every slider step hits its exact `maxRem` on tablet+ (1440 composition).
 *   - Narrow phones (320px–430px) scale down proportionally without overflowing
 *     even at extreme display sizes (scale 20–30).
 */
const RAIL_MIN_REM = 22;
const RAIL_MAX_REM = 64;

/** `.site-rail--nav` spans full viewport: 20rem (320px) → 90rem (1440px). */
const NAV_MIN_REM = 20;
const NAV_MAX_REM = 90;

/**
 * Map slider → heading rem at desktop rail width.
 * 1 → 1.36, 5 → 2.40, 10 → 3.70 (unchanged). Above 10 grows fast.
 */
function headingRemValue(scale: number): number {
  const n = clamp(scale, 1, TEXT_SIZE_SCALE_MAX);
  const base = 1.1 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.26;
  return base + Math.max(0, n - TEXT_SIZE_BASE_STEPS) * 0.5;
}

/**
 * Map slider → subheading rem at desktop rail width.
 * 4 → 1.33, 10 → 2.05 (unchanged). Above 10 grows fast.
 */
function subheadingRemValue(scale: number): number {
  const n = clamp(scale, 1, TEXT_SIZE_SCALE_MAX);
  const base = 0.85 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.12;
  return base + Math.max(0, n - TEXT_SIZE_BASE_STEPS) * 0.2;
}

/**
 * Linear fluid clamp between `minRem` (at `containerMinRem`) and `maxRem`
 * (at `containerMaxRem`) using container query width (`cqw`).
 */
function fluidClamp(
  minRem: number,
  maxRem: number,
  containerMinRem: number,
  containerMaxRem: number,
): string {
  const lo = Math.min(minRem, maxRem);
  const hi = Math.max(minRem, maxRem);
  if (hi - lo < 0.02) {
    return `${hi.toFixed(2)}rem`;
  }
  const slope = (hi - lo) / (containerMaxRem - containerMinRem);
  const slopeCqw = slope * 100;
  const intercept = lo - slope * containerMinRem;
  const sign = intercept >= 0 ? "+" : "-";
  const preferred =
    Math.abs(intercept) < 0.005
      ? `${slopeCqw.toFixed(2)}cqw`
      : `calc(${slopeCqw.toFixed(2)}cqw ${sign} ${Math.abs(intercept).toFixed(3)}rem)`;
  return `clamp(${lo.toFixed(2)}rem, ${preferred}, ${hi.toFixed(2)}rem)`;
}

/** Map slider → heading rem (the maximum at tablet+ width). */
export function headingSizeRem(scale: number): string {
  return `${headingRemValue(scale).toFixed(2)}rem`;
}

/** Map slider → subheading rem (the maximum at tablet+ width). */
export function subheadingSizeRem(scale: number): string {
  return `${subheadingRemValue(scale).toFixed(2)}rem`;
}

/**
 * Hero / overlay titles — same formula in studio, preview, and live.
 * Always keeps clear visual hierarchy above the mobile navbar brand while
 * hitting the exact slider rem on desktop.
 */
export function overlayHeadingFontSize(scale: number): string {
  const maxRem = headingRemValue(scale);
  const minRem = Math.min(maxRem, Math.max(1.75, Math.min(maxRem * 0.62, 3.0)));
  return fluidClamp(minRem, maxRem, RAIL_MIN_REM, RAIL_MAX_REM);
}

export function overlaySubheadingFontSize(scale: number): string {
  const maxRem = subheadingRemValue(scale);
  const minRem = Math.min(maxRem, Math.max(0.95, Math.min(maxRem * 0.72, 1.5)));
  return fluidClamp(minRem, maxRem, RAIL_MIN_REM, RAIL_MAX_REM);
}

/** In-flow section headings (not on a photo). */
export function sectionHeadingFontSize(scale: number): string {
  const maxRem = headingRemValue(scale);
  const minRem = Math.min(maxRem, Math.max(1.45, Math.min(maxRem * 0.6, 2.75)));
  return fluidClamp(minRem, maxRem, RAIL_MIN_REM, RAIL_MAX_REM);
}

export function sectionSubheadingFontSize(scale: number): string {
  const maxRem = subheadingRemValue(scale);
  const minRem = Math.min(maxRem, Math.max(0.92, Math.min(maxRem * 0.72, 1.45)));
  return fluidClamp(minRem, maxRem, RAIL_MIN_REM, RAIL_MAX_REM);
}

/**
 * Catalog CTA chip size. Same rem in studio, preview, and live.
 * 5 ≈ original HyperUI button (1rem type, ~2.75rem tall).
 */
function buttonFontRemValue(scale: number): number {
  const n = clamp(scale, 1, TEXT_SIZE_SCALE_MAX);
  const base = 0.7 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.06;
  return base + Math.max(0, n - TEXT_SIZE_BASE_STEPS) * 0.12;
}

export function catalogButtonSizeStyle(
  scale: number | string | undefined | null,
  fallback = 5,
): CSSProperties {
  const n = normalizeTextSizeScale(scale, fallback);
  const maxRem = buttonFontRemValue(n);
  const minRem = Math.min(maxRem, Math.max(0.8, maxRem * 0.88));
  const extra = Math.max(0, n - TEXT_SIZE_BASE_STEPS);
  const padY = 0.28 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.07 + extra * 0.04;
  const padX = 0.7 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.11 + extra * 0.06;
  const minH = 1.85 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.18 + extra * 0.1;
  return {
    fontSize: fluidClamp(minRem, maxRem, RAIL_MIN_REM, RAIL_MAX_REM),
    padding: `${padY.toFixed(2)}rem ${padX.toFixed(2)}rem`,
    minHeight: `${minH.toFixed(2)}rem`,
    lineHeight: 1.15,
  };
}

export function normalizeSizeScale(
  value: number | string | undefined | null,
  fallback: number,
  max: number = 10,
): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return clamp(Math.round(value), 1, max);
  }
  if (typeof value === "string") {
    // Legacy hero sizes
    if (value === "sm") return 3;
    if (value === "md") return 5;
    if (value === "lg") return 7;
    if (value === "xl") return 9;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return clamp(Math.round(parsed), 1, max);
  }
  return clamp(fallback, 1, max);
}

/** Heading / title / paragraph / nav word-height scale. */
export function normalizeTextSizeScale(
  value: number | string | undefined | null,
  fallback: number,
): number {
  return normalizeSizeScale(value, fallback, TEXT_SIZE_SCALE_MAX);
}

/** 0 = left edge, 50 = center, 100 = right edge. */
export function normalizeOffset(
  value: number | string | undefined | null,
  fallback: number,
): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return clamp(Math.round(value), 0, 100);
  }
  if (typeof value === "string") {
    if (value === "left") return 12;
    if (value === "center") return 50;
    if (value === "right") return 88;
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return clamp(Math.round(parsed), 0, 100);
  }
  return clamp(fallback, 0, 100);
}

export function textAlignFromOffset(offsetX: number): "left" | "center" | "right" {
  if (offsetX <= 33) return "left";
  if (offsetX >= 67) return "right";
  return "center";
}

/**
 * Extra Up↔Down rem travel for in-flow copy (0–100 slider, 50 = rest).
 * Horizontal range uses % of the section, not rem — rem + width:100% either
 * cancelled out or flew into overflow:hidden.
 */
export const FLOW_OFFSET_Y_REM = 8;

/**
 * Map Left↔Right 0–100 across the full parent (Visit band / site-rail).
 *
 * 50 = rest (no shift), same seat as before. 0 = far left, 100 = far right
 * (right edges of copy and parent line up). Copy is a bounded column so
 * translateX is % of the box — a 100%-wide box cancelled all movement.
 */
export function textOffsetStyle(
  offsetX: number,
  offsetY?: number,
): CSSProperties {
  const x = normalizeOffset(offsetX, 50);
  const y = offsetY == null ? null : normalizeOffset(offsetY, 50);
  const span = (x - 50) * 2;
  const shiftY =
    y == null
      ? null
      : `${(((y - 50) / 50) * FLOW_OFFSET_Y_REM).toFixed(2)}rem`;
  return {
    position: "relative",
    left: `${span}%`,
    transform: `translateX(${-span}%)`,
    width: "fit-content",
    maxWidth: "min(28rem, 90%)",
    boxSizing: "border-box",
    ...(shiftY == null ? {} : { marginTop: shiftY }),
    ...(shiftY == null
      ? {}
      : ({ "--site-flow-shift": shiftY } as CSSProperties)),
  };
}

/**
 * Extra Left↔Right / Up↔Down for one paragraph or button.
 * 50 = rest (stays in the column). Each step nudges a little — no snap.
 */
export function blockOffsetStyle(
  offsetX: number,
  offsetY?: number,
  opts?: { overlay?: boolean },
): CSSProperties {
  const x = normalizeOffset(offsetX, 50);
  const y = offsetY == null ? null : normalizeOffset(offsetY, 50);
  const shiftY =
    y == null
      ? null
      : `${(((y - 50) / 50) * 8).toFixed(2)}rem`;
  const span = (x - 50) * (opts?.overlay ? 0.55 : 0.7);
  return {
    position: "relative",
    left: `${span}%`,
    maxWidth: "100%",
    ...(shiftY == null ? {} : { marginTop: shiftY }),
  };
}

/**
 * Wrapper for overlay copy. `--site-copy-y` (0–100) splits the photo band
 * above/below the copy on every device: 0 = top, 50 = middle, 100 = bottom.
 */
export function overlayCopySlotStyle(offsetY: number): CSSProperties {
  return {
    "--site-copy-y": normalizeOffset(offsetY, 50),
  } as CSSProperties;
}

/** Share of the photo kept for overlay copy so it never wraps into a word-ladder. */
const OVERLAY_COPY_COL_PCT = 38;

/**
 * Absolute placement inside the full photo band (not the 64rem rail).
 *
 * Scrubbable 0–100 (50 = rest): a readable column whose left edge sits at `x%`.
 * Rest = right half of the photo. High slider values clamp so the column
 * never shrinks. Footer `pinToRail: false` keeps point placement.
 */
export function overlayCopyStyle(
  offsetX: number,
  offsetY: number,
  opts?: { pinToRail?: boolean },
): CSSProperties {
  const x = normalizeOffset(offsetX, 50);
  const y = normalizeOffset(offsetY, 50);

  if (opts?.pinToRail === false) {
    return {
      position: "absolute",
      left: `${x}%`,
      top: `${y}%`,
      transform: `translate(-${x}%, -${y}%)`,
      textAlign: textAlignFromOffset(x),
      width: "fit-content",
      maxWidth: "min(36rem, calc(100% - 1.5rem))",
      boxSizing: "border-box",
      overflowWrap: "break-word",
      zIndex: 10,
    };
  }

  const left = Math.min(x, 100 - OVERLAY_COPY_COL_PCT);
  return {
    position: "relative",
    left: `${left}%`,
    top: "auto",
    transform: "none",
    textAlign: "left",
    width: `min(28rem, ${OVERLAY_COPY_COL_PCT}%)`,
    maxWidth: `min(28rem, ${OVERLAY_COPY_COL_PCT}%)`,
    boxSizing: "border-box",
    overflowWrap: "break-word",
    paddingRight: "1.25rem",
    flex: "0 0 auto",
    zIndex: 10,
  };
}

function uiRemValue(scale: number): number {
  const n = clamp(scale, 1, TEXT_SIZE_SCALE_MAX);
  const base = 0.75 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.06;
  return base + Math.max(0, n - TEXT_SIZE_BASE_STEPS) * 0.08;
}

function navRemValue(scale: number): number {
  const n = clamp(scale, 1, TEXT_SIZE_SCALE_MAX);
  const base = 0.85 + Math.min(n, TEXT_SIZE_BASE_STEPS) * 0.175;
  return base + Math.max(0, n - TEXT_SIZE_BASE_STEPS) * 0.12;
}

/**
 * Footer / compact UI text size scale → rem.
 * Mid (5) ≈ 1.05rem; 10 ≈ 1.35rem (unchanged). Higher steps keep growing.
 */
export function uiTextSizeRem(scale: number): string {
  return `${uiRemValue(scale).toFixed(2)}rem`;
}

/**
 * Navbar brand / link / CTA word height.
 * Mid (5) ≈ 1.73rem; 10 ≈ 2.60rem (unchanged). Higher steps keep growing.
 */
export function navTextSizeRem(scale: number): string {
  return `${navRemValue(scale).toFixed(2)}rem`;
}

/**
 * Fluid navbar brand font size: scales gracefully down on phones (16–22px)
 * so long business names fit cleanly without truncation and stay smaller than
 * the hero headline, while hitting the exact `navTextSizeRem(scale)` on desktop.
 */
export function navBrandFontSize(scale: number): string {
  const n = clamp(scale, 1, TEXT_SIZE_SCALE_MAX);
  const maxRem = navRemValue(n);
  const capped = Math.min(n, TEXT_SIZE_BASE_STEPS);
  const minRem = Math.min(maxRem, 0.95 + capped * 0.035);
  return fluidClamp(minRem, maxRem, NAV_MIN_REM, NAV_MAX_REM);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
