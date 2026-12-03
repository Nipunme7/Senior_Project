import { describe, expect, it } from "vitest";
import {
  HERO_VARIANTS,
  SECTION_TYPES,
  SERVICES_VARIANTS,
} from "@/lib/types/website-config";
import {
  SITE_TEMPLATES,
  defaultTemplateForStyle,
  resolveRecipeVariant,
  resolveSiteTemplateId,
  slotVariantsForSection,
} from "@/lib/templates/site-templates";
import { VARIANTS_BY_TYPE } from "@/lib/sites/section-edit";

describe("site templates", () => {
  it("ships category recipes plus Essential", () => {
    expect(SITE_TEMPLATES.map((template) => template.id)).toEqual([
      "auto-detail",
      "cafe-hospitality",
      "beauty-care",
      "home-trades",
      "fitness-wellness",
      "professional-services",
      "essential",
    ]);
  });

  it("aliases legacy abstract template ids", () => {
    expect(resolveSiteTemplateId("noir-cinematic")).toBe("auto-detail");
    expect(resolveSiteTemplateId("quiet-minimal")).toBe("cafe-hospitality");
    expect(resolveSiteTemplateId("atelier-editorial")).toBe("beauty-care");
    expect(resolveSiteTemplateId("clear-professional")).toBe(
      "professional-services",
    );
  });

  it("only references implemented catalog variants", () => {
    for (const template of SITE_TEMPLATES) {
      for (const section of template.sections) {
        expect(SECTION_TYPES).toContain(section.type);
        const allowed = VARIANTS_BY_TYPE[section.type];
        expect(allowed).toContain(section.variant);
        for (const slot of section.slotVariants ?? []) {
          expect(allowed).toContain(slot);
        }
        if (section.fallbackVariant) {
          expect(allowed).toContain(section.fallbackVariant);
        }
        if (section.preferVideoVariant) {
          expect(allowed).toContain(section.preferVideoVariant);
        }
      }
    }
  });

  it("defaults style families to a matching category", () => {
    expect(defaultTemplateForStyle("luxury").id).toBe("beauty-care");
    expect(defaultTemplateForStyle("minimal").id).toBe("cafe-hospitality");
    expect(defaultTemplateForStyle("professional").id).toBe(
      "professional-services",
    );
    expect(defaultTemplateForStyle("modern").id).toBe("home-trades");
  });

  it("restricts editor slots to on-brand sub-designs", () => {
    const heroSlots = slotVariantsForSection(
      "auto-detail",
      "hero",
      HERO_VARIANTS,
    );
    expect(heroSlots).toContain("video-background");
    expect(heroSlots).toContain("split-right");
    expect(heroSlots).not.toContain("typographic-only");

    const serviceSlots = slotVariantsForSection(
      "cafe-hospitality",
      "services",
      SERVICES_VARIANTS,
    );
    expect(serviceSlots).toEqual(["photo-cards", "list", "cards", "icon-grid"]);
  });

  it("prefers video-background when a video exists", () => {
    const autoHero = SITE_TEMPLATES.find((t) => t.id === "auto-detail")!
      .sections.find((s) => s.type === "hero")!;
    expect(resolveRecipeVariant(autoHero, 2, 1)).toBe("video-background");
    expect(resolveRecipeVariant(autoHero, 2, 0)).toBe("fullscreen-image");
  });

  it("falls back when media is insufficient", () => {
    const cafeHero = SITE_TEMPLATES.find((t) => t.id === "cafe-hospitality")!
      .sections.find((s) => s.type === "hero")!;
    expect(resolveRecipeVariant(cafeHero, 0)).toBe("typographic-only");
    expect(resolveRecipeVariant(cafeHero, 2)).toBe("fullscreen-image");
  });
});
