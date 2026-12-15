/**
 * HyperUI marketing chrome (MIT — Copyright Mark Mead), themed via site CSS vars.
 * Structure from https://github.com/markmead/hyperui
 * Colors from WebsiteConfig theme: primary (bg), secondary (ink), accent (CTA).
 */

import type { CSSProperties, ReactNode } from "react";
import { normalizeSizeScale } from "@/lib/fonts/site-fonts";

const mitBtnBase =
  "box-border inline-flex max-w-full shrink-0 items-center justify-center rounded border text-center font-medium shadow-sm transition-colors";

/** Shared horizontal alignment for CTA groups (left / center / right). */
export function ctaAlignClass(align: "left" | "center" | "right"): string {
  if (align === "left") return "justify-start";
  if (align === "right") return "justify-end";
  return "justify-center";
}

/**
 * Responsive CTA group: buttons sit side-by-side when space permits and
 * wrap cleanly when labels or screens are narrow, keeping template alignment.
 */
export function ctaRowClasses(align: "left" | "center" | "right"): string {
  return `flex flex-wrap items-center gap-3 sm:gap-4 ${ctaAlignClass(align)}`;
}

/** HyperUI primary CTA — accent fill, ink from page background for contrast. */
export const mitBtnPrimary =
  `${mitBtnBase} border-[var(--site-accent)] bg-[var(--site-accent)] text-[var(--site-primary)] hover:opacity-90`;

/** HyperUI secondary CTA — bordered, ink-colored. */
export const mitBtnSecondary =
  `${mitBtnBase} border-[var(--site-secondary)]/20 bg-transparent text-[var(--site-secondary)] hover:bg-[var(--site-secondary)]/5`;

const mitBtnGhostOnMedia =
  `${mitBtnBase} border-white/90 bg-transparent text-white hover:bg-white/15`;

const mitBtnSolidOnMedia =
  `${mitBtnBase} border-white bg-white text-black hover:opacity-90`;

/**
 * Hero CTA classes. On photo/video heroes, ghost uses a white outline so
 * see-through buttons stay readable; solid uses a filled chip.
 */
export function heroButtonClass(
  style: "solid" | "ghost",
  options: {
    onMedia: boolean;
    tone?: "primary" | "secondary";
  },
): string {
  const tone = options.tone ?? "primary";
  if (options.onMedia) {
    if (style === "ghost") return mitBtnGhostOnMedia;
    // Primary keeps brand accent; secondary uses white so both stay readable.
    return tone === "secondary" ? mitBtnSolidOnMedia : mitBtnPrimary;
  }
  if (style === "ghost" || tone === "secondary") {
    return mitBtnSecondary;
  }
  return mitBtnPrimary;
}

export const mitSectionXPad = "px-4 sm:px-6 lg:px-8";

/** Owner section-height slider. 5 = original tall padding. */
export function normalizeSectionHeight(
  value: number | string | undefined | null,
  fallback = 5,
): number {
  return normalizeSizeScale(value, fallback, 10);
}

/**
 * Top/bottom padding for content sections. Same rem in studio and live.
 * 1 → 0.50rem (short), 5 → 5.00rem (old lg default), 10 → 10.63rem.
 */
export function sectionPadYRem(
  scale: number | string | undefined | null,
): string {
  const n = normalizeSectionHeight(scale, 5);
  return `${(0.5 + (n - 1) * 1.125).toFixed(2)}rem`;
}

export function sectionPadStyle(
  scale: number | string | undefined | null,
): CSSProperties {
  const y = sectionPadYRem(scale);
  return { paddingTop: y, paddingBottom: y };
}

export const mitSectionPad = `${mitSectionXPad} py-10 sm:py-14 lg:py-20`;

/**
 * Footer overlay height. Same rem in studio, preview, and live.
 * Unset / 1 starts compact (~8rem). Drag the slider up for more Up↔Down room
 * (10 → ~40rem). Other sections still default height 5; footer only uses 1.
 */
export function footerStageMinRem(
  scale: number | string | undefined | null,
): string {
  const n = normalizeSectionHeight(scale, 1);
  return `${(8 + (n - 1) * 3.55).toFixed(2)}rem`;
}

/** Use explicit rem padding only after the owner sets sectionHeight. */
export function sectionPadProps(
  scale: number | string | undefined | null,
): { className: string; style?: CSSProperties } {
  if (scale == null || scale === "") {
    return { className: mitSectionPad };
  }
  return { className: mitSectionXPad, style: sectionPadStyle(scale) };
}

/**
 * Width/height aspect for a full-bleed photo band from the same 1–10 slider.
 * Height is a fraction of width (not svh) so studio, preview, and live match.
 * 1 = short strip, 5 = 16/9, 10 = taller than square.
 */
export function mediaBandAspectRatio(
  scale: number | string | undefined | null,
): number {
  const n = normalizeSectionHeight(scale, 5);
  if (n <= 5) {
    return 3.15 + ((n - 1) * (16 / 9 - 3.15)) / 4;
  }
  return 16 / 9 + ((n - 5) * (0.88 - 16 / 9)) / 5;
}

/** CSS vars for MediaBand / video heroes. Undefined until the owner sets height. */
export function mediaBandHeightStyle(
  scale: number | string | undefined | null,
): CSSProperties | undefined {
  if (scale == null || scale === "") return undefined;
  const n = normalizeSectionHeight(scale, 5);
  const ratio = mediaBandAspectRatio(n);
  const phoneMin = 8 + (n - 1) * 2.6;
  return {
    "--site-media-band-aspect": `${ratio.toFixed(3)} / 1`,
    "--site-media-band-phone-min": `${phoneMin.toFixed(2)}rem`,
  } as CSSProperties;
}

export const mitSection =
  "site-rail mx-auto px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24";

export const mitCard =
  "min-w-0 rounded-lg border border-[var(--site-secondary)]/15 bg-[color-mix(in_srgb,var(--site-secondary)_5%,transparent)] p-5 sm:p-6";

export function MitEyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm font-medium text-[var(--site-accent)]">{children}</p>
  );
}

export function MitHeading({
  children,
  as: Tag = "h2",
  className = "",
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const sizes =
    Tag === "h1"
      ? "text-4xl font-bold text-[var(--site-secondary)] sm:text-5xl"
      : Tag === "h2"
        ? "text-3xl font-bold text-[var(--site-secondary)] sm:text-4xl"
        : "text-lg font-semibold text-[var(--site-secondary)]";
  return <Tag className={`${sizes} ${className}`}>{children}</Tag>;
}

export function MitBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`mt-4 text-base text-pretty text-[var(--site-secondary)]/70 sm:text-lg/relaxed ${className}`}
    >
      {children}
    </p>
  );
}
