import { describe, expect, it } from "vitest";
import {
  MOBILE_PREVIEW_WIDTH,
  PREVIEW_FRAME_PATH,
  PREVIEW_VIEWPORTS,
  SITECRAFT_PREVIEW_READY,
  SITECRAFT_PREVIEW_SCROLL,
  SITECRAFT_PREVIEW_UPDATE,
  isSitecraftPreviewScroll,
  isSitecraftPreviewUpdate,
  previewViewportById,
} from "@/lib/preview/mobile-preview-protocol";

describe("preview viewport protocol", () => {
  it("defines fixed device viewports for WYSIWYG iframes", () => {
    expect(PREVIEW_VIEWPORTS).toEqual([
      { id: "desktop", label: "Desktop", width: 1440, height: 900 },
      { id: "laptop", label: "Laptop", width: 1280, height: 800 },
      { id: "tablet", label: "Tablet", width: 768, height: 1024 },
      { id: "mobile", label: "Mobile", width: 390, height: 844 },
    ]);
    expect(MOBILE_PREVIEW_WIDTH).toBe(390);
    expect(previewViewportById("laptop").width).toBe(1280);
    expect(previewViewportById("unknown").id).toBe("desktop");
    expect(PREVIEW_FRAME_PATH).toBe("/owner/preview-frame");
    expect(SITECRAFT_PREVIEW_READY).toBe("sitecraft-preview-ready");
    expect(SITECRAFT_PREVIEW_UPDATE).toBe("sitecraft-preview-update");
    expect(SITECRAFT_PREVIEW_SCROLL).toBe("sitecraft-preview-scroll");
  });

  it("validates update and scroll postMessage payloads", () => {
    expect(
      isSitecraftPreviewUpdate({
        type: SITECRAFT_PREVIEW_UPDATE,
        config: { sections: [] },
        mediaById: {},
      }),
    ).toBe(true);
    expect(
      isSitecraftPreviewUpdate({
        type: SITECRAFT_PREVIEW_UPDATE,
        config: {},
      }),
    ).toBe(false);
    expect(
      isSitecraftPreviewScroll({
        type: SITECRAFT_PREVIEW_SCROLL,
        sectionId: "hero_01",
      }),
    ).toBe(true);
    expect(
      isSitecraftPreviewScroll({
        type: SITECRAFT_PREVIEW_SCROLL,
        sectionId: "",
      }),
    ).toBe(false);
  });
});
