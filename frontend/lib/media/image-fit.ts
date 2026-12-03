import type { CSSProperties } from "react";
import { normalizeOffset } from "@/lib/fonts/site-fonts";

/** Shared object-fit / object-position helpers for catalog media. */

export type ImageFit = "cover" | "contain";
export type ImagePosition = "center" | "top" | "bottom";

export function normalizeImageFit(
  value: string | undefined | null,
  fallback: ImageFit = "contain",
): ImageFit {
  return value === "contain" || value === "cover" ? value : fallback;
}

type MediaFitSection = {
  type: string;
  props: object;
};

/**
 * Legacy stubs / AI drafts used cover (crop). Full-bleed bands should show the
 * whole photo and scale by width so laptop and ultrawide match.
 */
export function withShowFullPhotos<T extends { sections: readonly MediaFitSection[] }>(
  config: T,
): T {
  let changed = false;
  const sections = config.sections.map((section) => {
    if (
      section.type !== "hero" &&
      section.type !== "about" &&
      section.type !== "services" &&
      section.type !== "gallery" &&
      section.type !== "cta" &&
      section.type !== "contact"
    ) {
      return section;
    }
    const props = section.props as { imageFit?: string };
    if (props.imageFit !== "cover") {
      return section;
    }
    changed = true;
    return {
      ...section,
      props: { ...props, imageFit: "contain" },
    };
  });
  return changed ? { ...config, sections: sections as T["sections"] } : config;
}

export function normalizeImagePosition(
  value: string | undefined | null,
  fallback: ImagePosition = "center",
): ImagePosition {
  return value === "top" || value === "bottom" || value === "center"
    ? value
    : fallback;
}

export function imageFitClass(fit: ImageFit): string {
  return fit === "contain" ? "object-contain" : "object-cover";
}

export function imagePositionClass(position: ImagePosition): string {
  if (position === "top") return "object-top";
  if (position === "bottom") return "object-bottom";
  return "object-center";
}

/** Owner photo-size slider. 5 = original default; high end is much larger. */
export const IMAGE_SIZE_SCALE_MAX = 30;

export function normalizeImageSize(
  value: number | string | undefined | null,
  fallback = 5,
): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : fallback;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(IMAGE_SIZE_SCALE_MAX, Math.max(1, Math.round(parsed)));
}

/**
 * Split photo + text: the picture itself scales (no padded grey frame).
 * Same formula in studio and live — never a chrome-specific boost.
 * n=5 matches the old default (~70% of the column). Above 10 the photo
 * can grow past the column.
 */
export function splitImageFrameStyle(
  scale: number | undefined | null,
  fit: ImageFit = "contain",
): CSSProperties {
  const n = normalizeImageSize(scale, 5);
  const widthPct = 40 + n * 6;
  const cap = `${(14 + n * 4.2).toFixed(2)}rem`;
  const maxWidth = n <= 10 ? "100%" : "none";
  if (fit === "cover") {
    return {
      width: `${widthPct}%`,
      maxWidth,
      height: cap,
    };
  }
  return {
    width: `${widthPct}%`,
    maxWidth,
    height: "auto",
    maxHeight: cap,
  };
}

/** Left/Right and Up/Down for the split photo — same 0–100 contract as copy. */
export function splitImageOffsetStyle(
  offsetX: number | string | undefined | null,
  offsetY: number | string | undefined | null,
): CSSProperties {
  const x = normalizeOffset(offsetX, 50);
  const y = normalizeOffset(offsetY, 50);
  // Rem nudge from center — not leftover column %, so a wide photo still moves.
  // X is larger than Y so Left/Right can travel across the section.
  const shiftX = `${((x - 50) * 1.25).toFixed(2)}rem`;
  const shiftY = `${((y - 50) * 0.55).toFixed(2)}rem`;
  return {
    position: "relative",
    transform: `translateX(${shiftX})`,
    marginTop: shiftY,
  };
}

/** CSS variables for the split grid — phone stays 1 column; md+ uses these. */
export function splitImageGridVars(
  scale: number | undefined | null,
  imageFirst: boolean,
): Record<string, string> {
  const n = normalizeImageSize(scale, 5);
  const imageFr = (0.45 + n * 0.11).toFixed(2);
  const textFr = "1";
  return {
    "--site-split-a": imageFirst ? `${imageFr}fr` : `${textFr}fr`,
    "--site-split-b": imageFirst ? `${textFr}fr` : `${imageFr}fr`,
  };
}
