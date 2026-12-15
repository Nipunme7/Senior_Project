import { describe, expect, it } from "vitest";
import { buildSectionTipsEditorState } from "@/lib/owner/section-tips-context";
import type { HeroSectionConfig } from "@/lib/types/website-config";

describe("section tips context", () => {
  it("sends variant, photo count, and heading length — not a full redesign brief", () => {
    const hero: HeroSectionConfig = {
      id: "hero_01",
      type: "hero",
      variant: "fullscreen-image",
      mediaIds: ["m1"],
      props: {
        headline: "Harbor Pine tasting room on the lake",
        subheadline: "Open weekends",
        ctaLabel: "Reserve",
        imageFit: "cover",
        textAlign: "left",
      },
    };
    const state = buildSectionTipsEditorState(hero, {
      mediaById: {
        m1: { id: "m1", type: "image", url: "/m1.jpg", alt: "room" },
      },
      templateId: "cafe-hospitality",
      previewDevice: "desktop",
      presentTypes: ["navbar", "hero", "footer"],
    });
    expect(state.variant).toBe("fullscreen-image");
    expect(state.photoCount).toBe(1);
    expect(state.editorState.headlineChars).toBe("36");
    expect(state.allowedVariants.length).toBeGreaterThan(1);
    expect(state.allowedVariants).not.toContain("video-background");
  });
});
