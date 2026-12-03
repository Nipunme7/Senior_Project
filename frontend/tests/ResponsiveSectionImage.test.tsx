import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";

describe("ResponsiveSectionImage", () => {
  it("renders one contain image when no phone override", () => {
    render(
      <ResponsiveSectionImage
        desktop={{
          id: "d1",
          type: "image",
          url: "https://example.com/desktop.jpg",
          alt: "Desktop",
        }}
        fit="contain"
        positionClass="object-center"
      />,
    );
    expect(screen.getAllByRole("img")).toHaveLength(1);
    const img = screen.getByAltText("Desktop");
    expect(img).toHaveAttribute("src", "https://example.com/desktop.jpg");
    expect(img.className).toContain("object-contain");
    expect(img.className).not.toContain("object-cover");
  });

  it("renders phone + desktop cover images when override differs", () => {
    render(
      <ResponsiveSectionImage
        desktop={{
          id: "d1",
          type: "image",
          url: "https://example.com/desktop.jpg",
          alt: "Desktop",
        }}
        mobile={{
          id: "m1",
          type: "image",
          url: "https://example.com/phone.jpg",
          alt: "Phone",
        }}
        fit="cover"
        positionClass="object-center"
      />,
    );
    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "https://example.com/phone.jpg");
    expect(images[0].className).toContain("md:hidden");
    expect(images[0].className).toContain("object-cover");
    expect(images[1]).toHaveAttribute("src", "https://example.com/desktop.jpg");
    expect(images[1].className).toContain("hidden");
    expect(images[1].className).toContain("md:block");
  });
});
