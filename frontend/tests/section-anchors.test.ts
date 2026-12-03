import { describe, expect, it } from "vitest";
import { resolveSectionId } from "@/lib/sites/section-anchors";

describe("resolveSectionId", () => {
  const sections = [
    { id: "hero_01", type: "hero", title: "Home", props: { headline: "Winery" } },
    { id: "about_01", type: "about", title: "Wines", props: { heading: "Wines" } },
    { id: "about_02", type: "about", title: "Wines", props: { heading: "Wines" } },
  ];

  it("keeps two same-named pages distinct by id", () => {
    expect(resolveSectionId(sections, "about_01", "Wines")).toBe("about_01");
    expect(resolveSectionId(sections, "about_02", "Wines")).toBe("about_02");
  });

  it("repairs a Wines button that was rewritten to the hero", () => {
    expect(resolveSectionId(sections, "hero_01", "Wines")).toBe("about_01");
  });
});
