import { describe, expect, it } from "vitest";
import {
  PREVIEW_VIEWPORTS,
  previewViewportById,
} from "@/lib/preview/preview-viewport";

describe("preview viewports", () => {
  it("keeps desktop wider than the old max-w-5xl card so md/lg breakpoints fire", () => {
    const desktop = previewViewportById("desktop");
    // Former DesktopSitePreview card was max-w-5xl (64rem ≈ 1024px).
    expect(desktop.width).toBeGreaterThan(1024);
    expect(desktop.width).toBe(1440);
  });

  it("covers the acceptance viewport ladder", () => {
    const widths = new Set(PREVIEW_VIEWPORTS.map((v) => v.width));
    expect(widths.has(1440)).toBe(true);
    expect(widths.has(1280)).toBe(true);
    expect(widths.has(768)).toBe(true);
    expect(widths.has(390)).toBe(true);
  });
});
