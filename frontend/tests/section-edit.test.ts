import { describe, expect, it } from "vitest";
import {
  insertSectionAfter,
  moveSection,
  nextSectionId,
  removeSectionFromConfig,
  replaceSectionInConfig,
  toggleMediaId,
} from "@/lib/sites/section-edit";
import type { WebsiteConfig } from "@/lib/types/website-config";

const baseConfig: WebsiteConfig = {
  siteName: "Harbor & Pine",
  theme: {
    style: "minimal",
    primaryColor: "#111111",
    secondaryColor: "#F4EFE7",
    accentColor: "#0f766e",
  },
  sections: [
    {
      id: "navbar_01",
      type: "navbar",
      variant: "transparent-overlay",
      props: {
        brandName: "Harbor",
        links: [
          { label: "Home", href: "#hero_01" },
          { label: "Offer", href: "#services_01" },
        ],
        ctaHref: "#services_01",
        ctaLabel: "Offer",
      },
    },
    {
      id: "hero_01",
      type: "hero",
      variant: "centered",
      props: { headline: "Hello" },
      mediaIds: ["m1"],
    },
    {
      id: "services_01",
      type: "services",
      variant: "list",
      props: {
        items: [{ name: "Design", description: "Full home" }],
      },
    },
    {
      id: "footer_01",
      type: "footer",
      variant: "basic",
      props: { brandName: "Harbor" },
    },
  ],
};

describe("section-edit helpers", () => {
  it("replaces one section without touching others", () => {
    const next = replaceSectionInConfig(baseConfig, {
      id: "hero_01",
      type: "hero",
      variant: "split-left",
      props: { headline: "Updated", subheadline: "Calm spaces" },
      mediaIds: ["m2"],
    });

    const hero = next.sections.find((section) => section.id === "hero_01");
    expect(hero?.props).toMatchObject({
      headline: "Updated",
      subheadline: "Calm spaces",
    });
    expect(hero).toMatchObject({ variant: "split-left", mediaIds: ["m2"] });
    expect(next.sections.find((section) => section.id === "services_01")).toEqual(
      baseConfig.sections.find((section) => section.id === "services_01"),
    );
  });

  it("rejects unknown section ids and type changes", () => {
    expect(() =>
      replaceSectionInConfig(baseConfig, {
        id: "missing",
        type: "hero",
        variant: "centered",
        props: { headline: "X" },
      }),
    ).toThrow(/not found/i);

    expect(() =>
      replaceSectionInConfig(baseConfig, {
        id: "hero_01",
        type: "about",
        variant: "text-only",
        props: { body: "Nope" },
      }),
    ).toThrow(/type cannot change/i);
  });

  it("toggles media ids for single and multi select", () => {
    expect(toggleMediaId(["m1"], "m2", { multi: false })).toEqual(["m2"]);
    expect(toggleMediaId(["m1"], "m1", { multi: false })).toEqual([]);
    expect(toggleMediaId(["m1"], "m2", { multi: true })).toEqual(["m1", "m2"]);
    expect(toggleMediaId(["m1", "m2"], "m1", { multi: true })).toEqual(["m2"]);
  });

  it("removes an addable section and cleans navbar links", () => {
    const next = removeSectionFromConfig(baseConfig, "services_01");
    expect(next.sections.map((section) => section.type)).toEqual([
      "navbar",
      "hero",
      "footer",
    ]);
    const navbar = next.sections.find((section) => section.type === "navbar");
    expect(navbar?.props.links).toEqual([{ label: "Home", href: "#hero_01" }]);
    expect(navbar?.props.ctaHref).toBe("#hero_01");
  });

  it("places a new page immediately after the section the owner picked", () => {
    const wines = {
      id: "about_02",
      type: "about" as const,
      variant: "text-only" as const,
      title: "Wines",
      props: { body: "Wines" },
    };
    const next = insertSectionAfter(baseConfig, wines, "hero_01");
    expect(next.sections.map((section) => section.id)).toEqual([
      "navbar_01",
      "hero_01",
      "about_02",
      "services_01",
      "footer_01",
    ]);
  });

  it("moves a content section down without passing the footer", () => {
    const withAbout = insertSectionAfter(
      baseConfig,
      {
        id: "about_01",
        type: "about",
        variant: "text-only",
        title: "Story",
        props: { body: "Story" },
      },
      "hero_01",
    );
    const down = moveSection(withAbout, "about_01", 1);
    expect(down.sections.map((section) => section.id)).toEqual([
      "navbar_01",
      "hero_01",
      "services_01",
      "about_01",
      "footer_01",
    ]);
    const blocked = moveSection(down, "about_01", 1);
    expect(blocked.sections.map((section) => section.id)).toEqual(
      down.sections.map((section) => section.id),
    );
  });

  it("issues about_02 when about_01 is already on the site", () => {
    expect(
      nextSectionId("about", [{ id: "about_01" }, { id: "hero_01" }]),
    ).toBe("about_02");
  });

  it("deleting one story page does not remove a second story’s menu button", () => {
    const nav = baseConfig.sections.find((section) => section.type === "navbar")!;
    const hero = baseConfig.sections.find((section) => section.type === "hero")!;
    const footer = baseConfig.sections.find((section) => section.type === "footer")!;
    const withTwoStories: WebsiteConfig = {
      ...baseConfig,
      sections: [
        {
          ...nav,
          props: {
            ...nav.props,
            links: [
              { label: "Home", href: "#hero_01" },
              { label: "Story", href: "#about_01" },
              { label: "Wines", href: "#about_02" },
            ],
            ctaHref: "#about_02",
            ctaLabel: "Wines",
          },
        },
        hero,
        {
          id: "about_01",
          type: "about",
          variant: "text-only",
          props: { body: "Story" },
        },
        {
          id: "about_02",
          type: "about",
          variant: "text-only",
          title: "Wines",
          props: { body: "Wines" },
        },
        footer,
      ],
    };
    const next = removeSectionFromConfig(withTwoStories, "about_02");
    const navbar = next.sections.find((section) => section.type === "navbar");
    expect(navbar?.props.links).toEqual([
      { label: "Home", href: "#hero_01" },
      { label: "Story", href: "#about_01" },
    ]);
    expect(navbar?.props.ctaHref).toBe("#hero_01");
    expect(next.sections.some((section) => section.id === "about_01")).toBe(true);
  });

  it("refuses to delete navbar, hero, or footer", () => {
    expect(() => removeSectionFromConfig(baseConfig, "hero_01")).toThrow(
      /can’t be deleted/i,
    );
    expect(() => removeSectionFromConfig(baseConfig, "navbar_01")).toThrow(
      /can’t be deleted/i,
    );
  });
});
