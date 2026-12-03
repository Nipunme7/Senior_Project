import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteRenderer } from "@/renderer/SiteRenderer";
import type { WebsiteConfig } from "@/lib/types/website-config";

const config: WebsiteConfig = {
  siteName: "Winery",
  theme: {
    style: "luxury",
    primaryColor: "#111111",
    secondaryColor: "#f4efe7",
    accentColor: "#6b1f2f",
  },
  sections: [
    {
      id: "about_01",
      type: "about",
      variant: "image-right",
      props: {
        titleText: "Est. 1994",
        heading: "Our Story",
        subheading: "Welcome to the winery.",
        body: "Legacy blob that should not show.",
        paragraphs: ["We farm the hills.", "Come sit on the patio."],
        headingAlign: "center",
        bodyAlign: "left",
        imageSize: 8,
      },
      mediaIds: ["barn"],
    },
  ],
};

describe("about story copy + photo size", () => {
  it("renders title, heading, subheading, and separate paragraphs", () => {
    render(
      <SiteRenderer
        config={config}
        mediaById={{
          barn: {
            id: "barn",
            url: "https://example.com/barn.jpg",
            alt: "Barn",
            type: "image",
          },
        }}
        chrome="live"
      />,
    );
    expect(screen.getByText("Est. 1994")).toBeTruthy();
    expect(screen.getByText("Our Story")).toBeTruthy();
    expect(screen.getByText("Welcome to the winery.")).toBeTruthy();
    expect(screen.getByText("We farm the hills.")).toBeTruthy();
    expect(screen.getByText("Come sit on the patio.")).toBeTruthy();
    expect(screen.queryByText("Legacy blob that should not show.")).toBeNull();
    const photo = screen.getByAltText("Barn");
    expect(photo.parentElement?.className).not.toMatch(/bg-\[var\(--site-secondary\)/);
    expect(screen.getByText("Our Story").style.textAlign).toBe("center");
    expect(screen.getByText("We farm the hills.").style.textAlign).toBe("left");
  });
});
