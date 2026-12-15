import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NavbarSection } from "@/components/site-sections/NavbarSection";
import type {
  NavbarSectionConfig,
  ThemeConfig,
} from "@/lib/types/website-config";

const theme: ThemeConfig = {
  style: "luxury",
  primaryColor: "#1a1a1a",
  secondaryColor: "#f4efe7",
  accentColor: "#6b1f2f",
};

function renderNav(
  props: Partial<NavbarSectionConfig["props"]> = {},
  variant: NavbarSectionConfig["variant"] = "transparent-overlay",
) {
  const section: NavbarSectionConfig = {
    id: "navbar_01",
    type: "navbar",
    variant,
    props: {
      brandName: "Winneshiek Wildberry Winery",
      links: [{ label: "Home", href: "#hero_01" }],
      ctaLabel: "Visit",
      ctaHref: "#contact_01",
      // Extreme stored nudges must never translate Visit off-canvas.
      brandOffsetX: 0,
      linksOffsetX: 100,
      ctaOffsetX: 100,
      ...props,
    },
  };
  return render(
    <NavbarSection
      id={section.id}
      type={section.type}
      variant={section.variant}
      props={section.props}
      media={[]}
      theme={theme}
    />,
  );
}

describe("NavbarSection layout contract", () => {
  it("does not apply transform from stored *OffsetX values", () => {
    renderNav();
    const visit = screen.getByRole("link", { name: "Visit" });
    expect(visit.style.transform).toBe("");
    expect(visit.getAttribute("style") ?? "").not.toMatch(/transform/i);

    const brand = screen.getByRole("link", {
      name: "Winneshiek Wildberry Winery",
    });
    expect(brand.style.transform).toBe("");
    expect(brand.getAttribute("style") ?? "").not.toMatch(/transform/i);
  });

  it("keeps Visit visible in the document with a full-bleed nav rail", () => {
    const { container } = renderNav();
    expect(container.querySelector(".site-rail--nav")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Visit" })).toBeInTheDocument();
  });

  it("includes a phone hamburger that hides from md up", () => {
    renderNav();
    const menu = screen.getByRole("button", { name: /open menu/i });
    expect(menu.className).toMatch(/md:hidden/);
  });

  it("vertically centers brand, links, and CTA in one flex row", () => {
    const { container } = renderNav();
    const row = container.querySelector(".site-rail--nav");
    expect(row?.className).toMatch(/items-center/);
  });

  it("applies owner menu and CTA colors", () => {
    renderNav({
      linkColor: "#abcdef",
      ctaColor: "#111111",
      ctaBackgroundColor: "#ffcc00",
    });
    const home = screen.getByRole("link", { name: "Home" });
    expect(home.style.color).toBe("rgb(171, 205, 239)");
    const visit = screen.getByRole("link", { name: "Visit" });
    expect(visit.style.color).toBe("rgb(17, 17, 17)");
    expect(visit.style.backgroundColor).toBe("rgb(255, 204, 0)");
  });
});
