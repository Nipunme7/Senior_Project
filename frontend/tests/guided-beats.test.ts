import { describe, expect, it } from "vitest";
import {
  DEFAULT_NAV_LINKS,
  alignSectionsWithNavbarOrder,
  applyNavLinksToExistingConfig,
  defaultGuidedSectionTypes,
  editableNavFromHref,
  hrefFromNavLink,
  navLinksFromHints,
  isFactoryDraftConfig,
  pruneConfigToNavAndStarter,
  buildSectionAiGuide,
  referenceMatchTips,
  scrollNavbarLinksForConfig,
  sectionsFromNavLinks,
  studioBeatsForSections,
  withWorkingScrollNav,
} from "@/lib/owner/guided-beats";
import type { WebsiteConfig } from "@/lib/types/website-config";

describe("guided-beats", () => {
  it("wires nav without typed URLs", () => {
    expect(hrefFromNavLink({ label: "Explore", mode: "scroll", target: "hero" })).toBe(
      "#hero_01",
    );
    expect(
      hrefFromNavLink({ label: "Visit", mode: "page", target: "contact" }),
    ).toBe("#contact_01");
  });

  it("maps legacy https hints into a Visit page", () => {
    expect(editableNavFromHref("Book", "https://example.com/book")).toEqual({
      label: "Book",
      mode: "page",
      target: "contact",
    });
    const fromAi = navLinksFromHints([
      { label: "Menu", mode: "scroll", target: "services" },
      { label: "Reserve", mode: "external", target: "https://example.com" },
    ]);
    expect(fromAi[0]).toMatchObject({ mode: "page", target: "services" });
    // External URLs must not invent a Contact section.
    expect(fromAi[1]).toMatchObject({ mode: "scroll", target: "hero" });
  });

  it("builds section plan from nav page choices", () => {
    expect(defaultGuidedSectionTypes()).toEqual(["navbar", "hero"]);
    expect(
      sectionsFromNavLinks([
        { label: "Explore", mode: "scroll", target: "hero" },
        { label: "Offer", mode: "page", target: "services" },
        { label: "Visit", mode: "page", target: "contact" },
      ]),
    ).toEqual(["navbar", "hero", "services", "contact"]);
    const beats = studioBeatsForSections([
      "navbar",
      "hero",
      "services",
      "contact",
      "footer",
    ]);
    expect(beats.map((b) => b.type)).toEqual([
      "navbar",
      "hero",
      "services",
      "contact",
      "footer",
    ]);
  });

  it("keeps defaults free of https", () => {
    expect(DEFAULT_NAV_LINKS.every((link) => !link.target.startsWith("http"))).toBe(
      true,
    );
  });

  it("builds reference match tips without asking for URLs", () => {
    const tips = referenceMatchTips("Soft hospitality look");
    expect(tips[0]).toContain("Soft hospitality look");
    expect(tips.join(" ").toLowerCase()).not.toContain("https");
  });

  it("keeps screenshot notes with this-section tips only", () => {
    const guide = buildSectionAiGuide({
      sectionType: "hero",
      rationale: "Soft hospitality look, full-bleed vineyard.",
      questions: [
        "Upload the opening photo that matches your reference vibe.",
        "Keep the headline short — your business name is fine.",
      ],
      coachNeeds: ["Final brand name spelling", "Menu labels"],
    });
    expect(guide.look).toContain("vineyard");
    expect(guide.tips.join(" ")).toMatch(/opening photo/i);
    expect(guide.tips.join(" ")).not.toMatch(/Menu labels/);
  });

  it("aligns section order with navbar button order", () => {
    const config = {
      siteName: "Shop",
      theme: {
        style: "modern",
        primaryColor: "#111",
        secondaryColor: "#eee",
        accentColor: "#0f7",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "split-logo",
          props: { brandName: "Shop", links: [] },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "centered",
          props: { headline: "Hello" },
        },
        {
          id: "about_01",
          type: "about",
          variant: "text-only",
          props: { body: "About" },
        },
        {
          id: "services_01",
          type: "services",
          variant: "cards",
          props: { items: [{ name: "A" }] },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "basic",
          props: {},
        },
      ],
    } as WebsiteConfig;

    const aligned = alignSectionsWithNavbarOrder(config, [
      { label: "Home", mode: "scroll", target: "hero" },
      { label: "Offer", mode: "page", target: "services" },
      { label: "Story", mode: "page", target: "about" },
    ]);

    expect(aligned.sections.map((section) => section.type)).toEqual([
      "navbar",
      "hero",
      "services",
      "about",
      "footer",
    ]);
  });

  it("orders two named story pages by the menu names, not as one about slot", () => {
    const config = {
      siteName: "Winery",
      theme: {
        style: "luxury",
        primaryColor: "#111",
        secondaryColor: "#eee",
        accentColor: "#c9a",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "transparent-overlay",
          props: { brandName: "Winery", links: [] },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "centered",
          props: { headline: "Hi" },
        },
        {
          id: "about_01",
          type: "about",
          title: "Story",
          variant: "text-only",
          props: { body: "Story" },
        },
        {
          id: "about_02",
          type: "about",
          title: "Wines",
          variant: "text-only",
          props: { heading: "OUR WINES", body: "Wines" },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "basic",
          props: {},
        },
      ],
    } as WebsiteConfig;

    const aligned = alignSectionsWithNavbarOrder(config, [
      { label: "Home", mode: "scroll", target: "hero" },
      { label: "Wines", mode: "page", target: "about_02" },
      { label: "Story", mode: "page", target: "about_01" },
    ]);

    expect(aligned.sections.map((section) => section.id)).toEqual([
      "navbar_01",
      "hero_01",
      "about_02",
      "about_01",
      "footer_01",
    ]);
  });

  it("applies navbar edits without wiping polished sections", () => {
    const existing = {
      siteName: "Rivermere",
      theme: {
        style: "luxury",
        primaryColor: "#111",
        secondaryColor: "#eee",
        accentColor: "#c4a",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "transparent-overlay",
          props: {
            brandName: "Rivermere",
            links: [{ label: "Home", href: "#hero_01" }],
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "fullscreen-image",
          props: {
            headline: "Polished headline",
            subheadline: "Keep me",
            imageFit: "contain",
          },
          mediaIds: ["photo-1"],
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "basic",
          props: { brandName: "Rivermere" },
        },
      ],
    } as WebsiteConfig;

    const next = applyNavLinksToExistingConfig(
      existing,
      [
        { label: "Home", mode: "scroll", target: "hero" },
        { label: "Story", mode: "page", target: "about" },
      ],
      { brandName: "Rivermere Estate" },
    );

    const hero = next.sections.find((section) => section.type === "hero");
    expect(hero?.props).toMatchObject({
      headline: "Polished headline",
      subheadline: "Keep me",
      imageFit: "contain",
    });
    expect(hero?.mediaIds).toEqual(["photo-1"]);
    // Menu edits must not auto-create About/Contact — owners use + Section.
    expect(next.sections.some((section) => section.type === "about")).toBe(false);
    const navbar = next.sections.find((section) => section.type === "navbar");
    expect(navbar?.props.brandName).toBe("Rivermere Estate");
    // Story→about isn't on the page yet → remaps to hero but keeps the label.
    expect(navbar?.props.links).toEqual([
      { label: "Home", href: "#hero_01" },
      { label: "Story", href: "#hero_01" },
    ]);
  });

  it("never treats a finished navbar/hero/footer site as a factory draft", () => {
    expect(
      isFactoryDraftConfig({
        siteName: "Winery",
        theme: {
          style: "luxury",
          primaryColor: "#111",
          secondaryColor: "#eee",
          accentColor: "#c9a",
        },
        sections: [
          {
            id: "navbar_01",
            type: "navbar",
            variant: "transparent-overlay",
            props: { brandName: "Winery" },
          },
          {
            id: "hero_01",
            type: "hero",
            variant: "fullscreen-image",
            props: { headline: "Winery", subheadline: "Local grapes." },
          },
          {
            id: "footer_01",
            type: "footer",
            variant: "basic",
            props: { brandName: "Winery" },
          },
        ],
      }),
    ).toBe(false);
  });

  it("only flags the createOwnerSite placeholder as a factory draft", () => {
    expect(
      isFactoryDraftConfig({
        siteName: "Winery",
        theme: {
          style: "modern",
          primaryColor: "#171615",
          secondaryColor: "#F4EFE7",
          accentColor: "#C4A579",
        },
        sections: [
          {
            id: "hero_01",
            type: "hero",
            variant: "centered",
            props: {
              headline: "Winery",
              subheadline: "Draft site — upload media, then generate with AI.",
            },
          },
        ],
      }),
    ).toBe(true);
  });

  it("prunes contact when the menu is Home-only", () => {
    const config = {
      siteName: "Winery",
      theme: {
        style: "luxury",
        primaryColor: "#111",
        secondaryColor: "#eee",
        accentColor: "#c9a",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "transparent-overlay",
          props: {
            brandName: "Winery",
            links: [
              { label: "Home", href: "#hero_01" },
              { label: "Visit", href: "#contact_01" },
            ],
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "fullscreen-image",
          props: { headline: "Winery" },
        },
        {
          id: "contact_01",
          type: "contact",
          variant: "simple",
          props: { heading: "Contact" },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "basic",
          props: { brandName: "Winery" },
        },
      ],
    } as WebsiteConfig;

    const next = pruneConfigToNavAndStarter(config, DEFAULT_NAV_LINKS);
    expect(next.sections.map((section) => section.type)).toEqual([
      "navbar",
      "hero",
      "footer",
    ]);
  });

  it("does not let the default Home-only list wipe saved Wines and Story buttons", () => {
    const config = {
      siteName: "Winery",
      theme: {
        style: "luxury",
        primaryColor: "#111",
        secondaryColor: "#eee",
        accentColor: "#c9a",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          props: {
            brandName: "Winery",
            links: [
              { label: "Home", href: "#hero_01" },
              { label: "Wines", href: "#about_01" },
              { label: "Our Story", href: "#about_02" },
            ],
          },
        },
        { id: "hero_01", type: "hero", props: { headline: "Hi" } },
        {
          id: "about_01",
          type: "about",
          title: "Wines",
          props: { heading: "Wines", body: "Red" },
        },
        {
          id: "about_02",
          type: "about",
          title: "Our Story",
          props: { heading: "Our Story", body: "Hello" },
        },
        { id: "footer_01", type: "footer", props: {} },
      ],
    } as WebsiteConfig;

    const next = withWorkingScrollNav(config, DEFAULT_NAV_LINKS);
    const navbar = next.sections.find((section) => section.type === "navbar");
    expect(navbar?.props.links).toEqual([
      { label: "Home", href: "#hero_01" },
      { label: "Wines", href: "#about_01" },
      { label: "Our Story", href: "#about_02" },
    ]);
  });

  it("keeps two Wines menu buttons when they point at two different pages", () => {
    const config = {
      siteName: "Winery",
      theme: {
        style: "luxury",
        primaryColor: "#111",
        secondaryColor: "#eee",
        accentColor: "#c9a",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          props: {
            brandName: "Winery",
            links: [{ label: "Home", href: "#hero_01" }],
          },
        },
        { id: "hero_01", type: "hero", props: { headline: "Hi" } },
        {
          id: "about_01",
          type: "about",
          title: "Wines",
          props: { heading: "Wines", body: "Red" },
        },
        {
          id: "about_02",
          type: "about",
          title: "Wines",
          props: { heading: "Wines", body: "White" },
        },
        { id: "footer_01", type: "footer", props: {} },
      ],
    } as WebsiteConfig;

    const next = withWorkingScrollNav(config, [
      { label: "Home", mode: "scroll", target: "hero" },
      { label: "Wines", mode: "page", target: "about_01" },
      { label: "Wines", mode: "page", target: "about_02" },
    ]);
    const navbar = next.sections.find((section) => section.type === "navbar");
    expect(navbar?.props.links).toEqual([
      { label: "Home", href: "#hero_01" },
      { label: "Wines", href: "#about_01" },
      { label: "Wines", href: "#about_02" },
    ]);
  });

  it("rewrites invented nav destinations to real in-page sections", () => {
    const preferred = [
      { label: "Explore", mode: "scroll" as const, target: "hero" },
      { label: "Our Wines", mode: "page" as const, target: "services" },
      { label: "Visit", mode: "page" as const, target: "contact" },
    ];
    // Owner labels only — do not invent Story/Gallery for other sections.
    expect(
      scrollNavbarLinksForConfig(
        ["navbar", "hero", "services", "about", "contact", "footer"],
        preferred,
      ),
    ).toEqual([
      { label: "Explore", href: "#hero_01" },
      { label: "Our Wines", href: "#services_01" },
      { label: "Visit", href: "#contact_01" },
    ]);

    // Sparse Top menu stays sparse even when Offer/Story sections exist.
    expect(
      scrollNavbarLinksForConfig(
        ["navbar", "hero", "services", "about", "contact", "footer"],
        DEFAULT_NAV_LINKS,
      ),
    ).toEqual([{ label: "Home", href: "#hero_01" }]);

    // Missing page destination → scroll main front instead of a dead link.
    expect(
      scrollNavbarLinksForConfig(["navbar", "hero", "footer"], [
        { label: "Our Wines", mode: "page", target: "services" },
      ]),
    ).toEqual([{ label: "Our Wines", href: "#hero_01" }]);

    // Multiple custom labels may share the same destination.
    expect(
      scrollNavbarLinksForConfig(["navbar", "hero", "footer"], [
        { label: "Home", mode: "scroll", target: "hero" },
        { label: "Top", mode: "scroll", target: "hero" },
      ]),
    ).toEqual([
      { label: "Home", href: "#hero_01" },
      { label: "Top", href: "#hero_01" },
    ]);

    // Home text link stays visible even when solid CTA is also Home.
    const homeCta = withWorkingScrollNav(
      {
        sections: [
          {
            id: "navbar_01",
            type: "navbar",
            props: {
              brandName: "Winery",
              links: [{ label: "Home", href: "#hero_01" }],
              ctaHref: "#hero_01",
              ctaLabel: "Home",
            },
          },
          { id: "hero_01", type: "hero", props: { headline: "Hi" } },
        ],
      },
      [{ label: "Home", mode: "scroll", target: "hero" }],
    );
    expect(
      homeCta.sections.find((section) => section.type === "navbar")?.props.links,
    ).toEqual([{ label: "Home", href: "#hero_01" }]);

    const repaired = withWorkingScrollNav(
      {
        sections: [
          {
            id: "navbar_01",
            type: "navbar",
            props: {
              brandName: "Winery",
              links: [
                { label: "Our Wines", href: "#menu" },
                { label: "Our Story", href: "https://nowhere.test" },
                { label: "Contact", href: "#contact_01" },
              ],
              ctaHref: "#missing",
              ctaLabel: "Visit",
            },
          },
          {
            id: "hero_01",
            type: "hero",
            props: { headline: "Hi", ctaHref: "#ghost", ctaLabel: "Go" },
          },
          { id: "about_01", type: "about", props: { body: "Story" } },
          { id: "services_01", type: "services", props: { items: [] } },
          { id: "contact_01", type: "contact", props: { heading: "Visit" } },
        ],
      },
      null,
    );
    const nav = repaired.sections.find((section) => section.type === "navbar");
    // Salvaged owner labels (no auto-added Gallery/Next). Contact stays —
    // CTA Visit only dedupes a text link also named Visit.
    expect(nav?.props.links).toEqual([
      { label: "Our Wines", href: "#services_01" },
      { label: "Our Story", href: "#about_01" },
      { label: "Contact", href: "#contact_01" },
    ]);
    expect(nav?.props.ctaHref).toBe("#contact_01");
    expect(nav?.props.ctaLabel).toBe("Visit");
    const hero = repaired.sections.find((section) => section.type === "hero");
    expect(hero?.props.ctaHref).toBe("#contact_01");

    const independent = withWorkingScrollNav(
      {
        sections: [
          {
            id: "navbar_01",
            type: "navbar",
            props: {
              brandName: "Winery",
              links: [{ label: "Visit", href: "#contact_01" }],
              ctaHref: "#about_01",
              ctaLabel: "Visit",
            },
          },
          { id: "hero_01", type: "hero", props: { headline: "Hi" } },
          { id: "about_01", type: "about", props: { body: "Story" } },
          { id: "contact_01", type: "contact", props: { heading: "Visit" } },
        ],
      },
      [{ label: "Visit", mode: "page", target: "contact" }],
    );
    const independentNav = independent.sections.find((s) => s.type === "navbar");
    expect(independentNav?.props.ctaLabel).toBe("Visit");
    expect(independentNav?.props.ctaHref).toBe("#about_01");
    expect(independentNav?.props.links).toEqual(
      expect.arrayContaining([{ label: "Visit", href: "#contact_01" }]),
    );
  });
});
