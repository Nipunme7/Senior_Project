import { describe, expect, it } from "vitest";
import { enrichFooterFromSite } from "@/lib/sites/footer-ready";
import type { WebsiteConfig } from "@/lib/types/website-config";

const base: WebsiteConfig = {
  siteName: "Winery",
  theme: {
    style: "minimal",
    primaryColor: "#111",
    secondaryColor: "#eee",
    accentColor: "#722",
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
      variant: "centered",
      props: { headline: "Winery" },
    },
    {
      id: "contact_01",
      type: "contact",
      variant: "simple",
      props: {
        heading: "Visit",
        address: "123 Vine St",
        phone: "555-0100",
        email: "hi@winery.test",
        hours: "Sat–Sun 11–5",
      },
    },
    {
      id: "footer_01",
      type: "footer",
      variant: "mega-columns",
      props: { brandName: "Winery", copyright: "© Winery" },
    },
  ],
};

describe("enrichFooterFromSite", () => {
  it("fills empty footer slots from Visit, not the menu", () => {
    const next = enrichFooterFromSite(base);
    const footer = next.sections.find((section) => section.type === "footer");
    expect(footer?.props).toMatchObject({
      address: "123 Vine St",
      phone: "555-0100",
      email: "hi@winery.test",
      hours: "Sat–Sun 11–5",
    });
    expect(footer?.props.links).toBeUndefined();
  });

  it("does not overwrite owner-written footer details", () => {
    const owned: WebsiteConfig = {
      ...base,
      sections: base.sections.map((section) =>
        section.type === "footer"
          ? {
              ...section,
              props: {
                ...section.props,
                address: "Tasting room only",
                social: { instagram: "https://instagram.com/winery" },
              },
            }
          : section,
      ),
    };
    const next = enrichFooterFromSite(owned);
    const footer = next.sections.find((section) => section.type === "footer");
    expect(footer?.props.address).toBe("Tasting room only");
    expect(footer?.props.social).toEqual({
      instagram: "https://instagram.com/winery",
    });
  });
});
