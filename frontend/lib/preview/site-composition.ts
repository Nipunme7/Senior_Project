import { previewViewportById } from "@/lib/preview/preview-viewport";

/** Matches owner Desktop preview iframe — tablet+ locks to this width. */
export const SITE_COMPOSITION_WIDTH = previewViewportById("desktop").width;

/**
 * Below this, phone uses its own fluid layout (Tailwind `md`).
 * Tablet and up share the scaled 1440 composition.
 */
export const SITE_COMPOSITION_MIN_WIDTH = 768;

/**
 * Uniform scale so a fixed 1440px canvas fills the viewport width on tablet+.
 * Phone (&lt;768) stays fluid with a separate layout schema.
 * Exact 1440 → scale 1 (lock stays fluid, no transform).
 */
export function compositionScaleForWidth(viewportWidth: number): {
  active: boolean;
  scale: number;
} {
  if (viewportWidth < SITE_COMPOSITION_MIN_WIDTH) {
    return { active: false, scale: 1 };
  }
  return {
    active: true,
    scale: viewportWidth / SITE_COMPOSITION_WIDTH,
  };
}
