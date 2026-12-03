import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionEditor } from "@/components/owner/SectionEditor";
import type { SiteSection } from "@/lib/types/website-config";

function stub(partial: Record<string, unknown> & { id: string; type: string }): SiteSection {
  return {
    variant: "default",
    props: {},
    ...partial,
  } as unknown as SiteSection;
}

describe("navbar destination options", () => {
  it("gives each custom about page a unique Goes-to option (no duplicate React keys)", () => {
    const navbar = stub({
      id: "navbar_01",
      type: "navbar",
      variant: "transparent-overlay",
      props: {
        brandName: "Winery",
        links: [{ label: "Wines", href: "#about_02" }],
        ctaLabel: "Visit",
        ctaHref: "#hero_01",
      },
    });
    const sections: SiteSection[] = [
      navbar,
      stub({ id: "hero_01", type: "hero", props: { headline: "Winery" } }),
      stub({
        id: "about_01",
        type: "about",
        title: "Story",
        studioMode: "blank",
        props: { heading: "Our story" },
      }),
      stub({
        id: "about_02",
        type: "about",
        title: "Wines",
        studioMode: "blank",
        props: { heading: "OUR WINES" },
      }),
    ];

    const { container } = render(
      <SectionEditor
        section={navbar}
        presentSections={sections}
        mediaById={{}}
        onCancel={() => {}}
        onSave={() => {}}
      />,
    );

    const selects = [...container.querySelectorAll("select")];
    expect(selects.length).toBeGreaterThan(0);
    for (const select of selects) {
      const values = [...select.querySelectorAll("option")].map(
        (option) => (option as HTMLOptionElement).value,
      );
      if (!values.includes("about_01")) continue;
      expect(values).toContain("about_02");
      expect(new Set(values).size, select.outerHTML).toBe(values.length);
    }
  });

  it("lists two Offer pages by the names the owner gave them", () => {
    const navbar = stub({
      id: "navbar_01",
      type: "navbar",
      variant: "transparent-overlay",
      props: {
        brandName: "Winery",
        links: [],
        ctaLabel: "Visit",
        ctaHref: "#hero_01",
      },
    });
    const sections: SiteSection[] = [
      navbar,
      stub({ id: "hero_01", type: "hero", props: { headline: "Winery" } }),
      stub({
        id: "services_01",
        type: "services",
        title: "Tasting flights",
        props: { heading: "Flights", items: [] },
      }),
      stub({
        id: "services_02",
        type: "services",
        title: "Bottles",
        props: { heading: "Bottles", items: [] },
      }),
    ];
    const { getAllByText } = render(
      <SectionEditor
        section={navbar}
        presentSections={sections}
        mediaById={{}}
        onCancel={() => {}}
        onSave={() => {}}
      />,
    );
    expect(getAllByText("Tasting flights").length).toBeGreaterThan(0);
    expect(getAllByText("Bottles").length).toBeGreaterThan(0);
  });
});
