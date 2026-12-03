import { describe, expect, it } from "vitest";
import {
  SITE_COMPOSITION_MIN_WIDTH,
  SITE_COMPOSITION_WIDTH,
  compositionScaleForWidth,
} from "@/lib/preview/site-composition";
import { previewViewportById } from "@/lib/preview/preview-viewport";

describe("site composition lock", () => {
  it("matches the Desktop preview width and phone breakpoint", () => {
    expect(SITE_COMPOSITION_WIDTH).toBe(previewViewportById("desktop").width);
    expect(SITE_COMPOSITION_WIDTH).toBe(1440);
    expect(SITE_COMPOSITION_MIN_WIDTH).toBe(768);
  });

  it("keeps phone fluid and scales tablet+ from the 1440 canvas", () => {
    expect(compositionScaleForWidth(390)).toEqual({
      active: false,
      scale: 1,
    });
    expect(compositionScaleForWidth(767)).toEqual({
      active: false,
      scale: 1,
    });
    expect(compositionScaleForWidth(768)).toEqual({
      active: true,
      scale: 768 / 1440,
    });
    expect(compositionScaleForWidth(1280)).toEqual({
      active: true,
      scale: 1280 / 1440,
    });
    expect(compositionScaleForWidth(1440)).toEqual({
      active: true,
      scale: 1,
    });
    expect(compositionScaleForWidth(1920)).toEqual({
      active: true,
      scale: 1920 / 1440,
    });
  });

  it("uses scale 1 at desktop so the lock can stay fluid (no transform)", () => {
    expect(compositionScaleForWidth(SITE_COMPOSITION_WIDTH).scale).toBe(1);
  });
});
