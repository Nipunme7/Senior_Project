import { describe, expect, it } from "vitest";
import { demoMediaById } from "@/lib/demo/media";
import type { SiteSection } from "@/lib/types/website-config";
import { makeConfig, renderSite } from "./helpers";

function renderSections(sections: SiteSection[]) {
  return renderSite(makeConfig(sections, { siteName: "Variant Site" }));
}

describe("section variants", () => {
  it("renders important hero variants", () => {
    for (const variant of ["centered", "split-left", "split-right", "fullscreen-image"] as const) {
      const { getByRole, unmount } = renderSections([
        {
          id: "hero_01",
          type: "hero",
          variant,
          props: { headline: `Hero ${variant}` },
          mediaIds: ["media_01"],
        },
      ]);

      expect(getByRole("heading", { name: `Hero ${variant}` })).toBeInTheDocument();
      unmount();
    }
  });

  it("uses the photo when video-background is set without a video", () => {
    const { getByRole, getByAltText } = renderSections([
      {
        id: "hero_01",
        type: "hero",
        variant: "video-background",
        props: { headline: "Hero photo fallback" },
        mediaIds: ["media_01"],
      },
    ]);

    expect(
      getByRole("heading", { name: "Hero photo fallback" }),
    ).toBeInTheDocument();
    expect(
      getByAltText("Dark luxury barber shop with leather chairs and warm lighting"),
    ).toBeInTheDocument();
  });

  it("plays an uploaded clip on video-background instead of collapsing copy", () => {
    const { container, getByRole } = renderSite(
      makeConfig([
        {
          id: "hero_01",
          type: "hero",
          variant: "video-background",
          props: { headline: "Harvest night" },
          mediaIds: ["clip_01", "media_01"],
        },
      ]),
      {
        ...demoMediaById,
        clip_01: {
          id: "clip_01",
          type: "video",
          url: "/demo/winery-hero.mp4",
          alt: "Winery harvest clip",
        },
      },
    );

    const video = container.querySelector("video");
    expect(video).toBeTruthy();
    expect(video?.getAttribute("src")).toBe("/demo/winery-hero.mp4");
    expect(video?.getAttribute("poster")).toBe("/demo/barber-hero.jpg");
    expect(video?.className).toMatch(/site-media-band__img--desktop/);
    const phoneStill = container.querySelector('img[data-media-role="mobile"]');
    expect(phoneStill?.getAttribute("src")).toBe("/demo/barber-hero.jpg");
    expect(getByRole("heading", { name: "Harvest night" })).toBeInTheDocument();
    expect(container.querySelector(".site-media-band")).toBeTruthy();
  });

  it("keeps a phone-only photo when desktop plays a video", () => {
    const { container } = renderSite(
      makeConfig([
        {
          id: "hero_01",
          type: "hero",
          variant: "video-background",
          props: { headline: "Harvest night" },
          mediaIds: ["clip_01", "media_01"],
          mobileMediaIds: ["media_02"],
        },
      ]),
      {
        ...demoMediaById,
        clip_01: {
          id: "clip_01",
          type: "video",
          url: "/demo/winery-hero.mp4",
          alt: "Winery harvest clip",
        },
      },
    );

    expect(
      container.querySelector('img[data-media-role="mobile"]')?.getAttribute("src"),
    ).toBe("/demo/barber-cut.jpg");
    expect(container.querySelector("video")?.getAttribute("src")).toBe(
      "/demo/winery-hero.mp4",
    );
    expect(container.querySelector("video")?.className).toMatch(
      /site-media-band__img--desktop/,
    );
  });

  it("renders about, services, pricing, and gallery variants used by the demos", () => {
    const { getByRole, getByText, getByAltText } = renderSections([
      {
        id: "about_01",
        type: "about",
        variant: "image-right",
        props: { heading: "About image-right", body: "About copy." },
        mediaIds: ["media_06"],
      },
      {
        id: "about_fullscreen",
        type: "about",
        variant: "fullscreen-image",
        props: { heading: "About fullscreen", body: "Full bleed story." },
        mediaIds: ["media_06"],
      },
      {
        id: "about_02",
        type: "about",
        variant: "text-only",
        props: { heading: "About text-only", body: "Text only copy." },
      },
      {
        id: "services_01",
        type: "services",
        variant: "cards",
        props: { heading: "Service cards", items: [{ name: "Card Item", price: "$1" }] },
      },
      {
        id: "services_02",
        type: "services",
        variant: "list",
        props: { heading: "Service list", items: [{ name: "List Item", price: "$2" }] },
      },
      {
        id: "pricing_01",
        type: "pricing",
        variant: "cards",
        props: { heading: "Pricing cards", items: [{ name: "Plan A", price: "$30" }] },
      },
      {
        id: "pricing_02",
        type: "pricing",
        variant: "simple-list",
        props: { heading: "Pricing list", items: [{ name: "Drip", price: "$4" }] },
      },
      {
        id: "gallery_01",
        type: "gallery",
        variant: "masonry",
        props: { heading: "Masonry gallery" },
        mediaIds: ["media_02", "media_03"],
      },
      {
        id: "gallery_02",
        type: "gallery",
        variant: "grid",
        props: { heading: "Grid gallery" },
        mediaIds: ["cafe_03"],
      },
    ]);

    expect(getByRole("heading", { name: "About image-right" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "About fullscreen" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "About text-only" })).toBeInTheDocument();
    expect(getByText("Card Item")).toBeInTheDocument();
    expect(getByText("List Item")).toBeInTheDocument();
    expect(getByText("Plan A")).toBeInTheDocument();
    expect(getByText("Drip")).toBeInTheDocument();
    expect(getByRole("heading", { name: "Masonry gallery" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "Grid gallery" })).toBeInTheDocument();
    expect(getByAltText("Barber giving a precise scissor haircut")).toBeInTheDocument();
  });

  it("renders testimonial, CTA, contact, and footer variants", () => {
    const { getByRole, getByText, getByTitle } = renderSections([
      {
        id: "testimonials_01",
        type: "testimonials",
        variant: "featured-quote",
        props: {
          heading: "Featured quotes",
          items: [{ quote: "Featured line", name: "Alex" }],
        },
      },
      {
        id: "testimonials_02",
        type: "testimonials",
        variant: "cards",
        props: {
          heading: "Quote cards",
          items: [{ quote: "Card line", name: "Sam" }],
        },
      },
      {
        id: "cta_01",
        type: "cta",
        variant: "banner",
        props: { heading: "Banner CTA", ctaLabel: "Book", ctaHref: "#contact_01" },
      },
      {
        id: "cta_02",
        type: "cta",
        variant: "image-background",
        props: { heading: "Image CTA", ctaLabel: "Visit", ctaHref: "#contact_01" },
        mediaIds: ["cafe_06"],
      },
      {
        id: "contact_01",
        type: "contact",
        variant: "split",
        props: { heading: "Split contact", email: "split@example.com" },
      },
      {
        id: "contact_02",
        type: "contact",
        variant: "map-right",
        props: {
          heading: "Map contact",
          address: "1 Main Street",
          mapEmbedUrl: "https://www.openstreetmap.org/export/embed.html",
        },
      },
      {
        id: "footer_01",
        type: "footer",
        variant: "basic",
        props: { tagline: "Basic footer", copyright: "© Test" },
      },
    ]);

    expect(getByText(/Featured line/)).toBeInTheDocument();
    expect(getByText(/Card line/)).toBeInTheDocument();
    expect(getByRole("heading", { name: "Banner CTA" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "Image CTA" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "Split contact" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "Map contact" })).toBeInTheDocument();
    expect(getByTitle("Location map")).toBeInTheDocument();
    expect(getByText("Basic footer")).toBeInTheDocument();
  });

  it("does not invent a second hero button or empty footer placeholders", () => {
    const { queryByRole, queryByText } = renderSections([
      {
        id: "hero_01",
        type: "hero",
        variant: "fullscreen-image",
        props: { headline: "Quiet rooms", ctaLabel: "Book now", ctaHref: "#contact_01" },
        mediaIds: ["media_01"],
      },
      {
        id: "footer_01",
        type: "footer",
        variant: "basic",
        props: { copyright: "© Harbor" },
      },
    ]);

    expect(queryByRole("link", { name: "Book now" })).toBeInTheDocument();
    expect(queryByRole("link", { name: "Learn More" })).not.toBeInTheDocument();
    expect(queryByText(/Add your address/i)).not.toBeInTheDocument();
    expect(queryByText(/Add your phone/i)).not.toBeInTheDocument();
    expect(queryByText(/Add Instagram/i)).not.toBeInTheDocument();
  });

  it("renders contact social links and phase 1 layout variants", () => {
    const { getByRole, getByText, getAllByText, unmount } = renderSections([
      {
        id: "navbar_01",
        type: "navbar",
        variant: "split-logo",
        props: {
          brandName: "Phase Brand",
          ctaLabel: "Book",
          ctaHref: "#contact_01",
        },
      },
      {
        id: "hero_phase",
        type: "hero",
        variant: "luxury-centered",
        props: {
          headline: "Editorial Hero",
          eyebrow: "Since 1990",
          subheadline: "Quiet craft.",
        },
        mediaIds: ["media_01"],
      },
      {
        id: "about_phase",
        type: "about",
        variant: "manifesto",
        props: {
          heading: "Manifesto about",
          body: "We keep it simple.",
          principles: ["Care", "Craft"],
        },
      },
      {
        id: "services_phase",
        type: "services",
        variant: "numbered-list",
        props: {
          heading: "Numbered services",
          items: [{ name: "Cut", description: "Classic cut" }],
        },
      },
      {
        id: "gallery_phase",
        type: "gallery",
        variant: "hover-captions",
        props: { heading: "Caption gallery" },
        mediaIds: ["media_02", "media_03"],
      },
      {
        id: "contact_social",
        type: "contact",
        variant: "simple",
        props: {
          heading: "Social contact",
          email: "hello@example.com",
          social: {
            instagram: "https://instagram.com/example",
            facebook: "https://facebook.com/example",
          },
        },
      },
      {
        id: "footer_phase",
        type: "footer",
        variant: "minimal-inline",
        props: {
          brandName: "Inline Brand",
          copyright: "© Phase",
          social: { twitter: "https://x.com/example" },
        },
      },
    ]);

    expect(getByText("Phase Brand")).toBeInTheDocument();
    expect(getByRole("heading", { name: "Editorial Hero" })).toBeInTheDocument();
    expect(getByText("Since 1990")).toBeInTheDocument();
    expect(getByRole("heading", { name: "Manifesto about" })).toBeInTheDocument();
    expect(getByText("Care")).toBeInTheDocument();
    expect(getByText("Cut")).toBeInTheDocument();
    expect(getByRole("heading", { name: "Caption gallery" })).toBeInTheDocument();
    expect(getByRole("heading", { name: "Social contact" })).toBeInTheDocument();
    expect(getAllByText(/Instagram/).length).toBeGreaterThan(0);
    expect(getAllByText(/Facebook/).length).toBeGreaterThan(0);
    expect(getByText("Inline Brand")).toBeInTheDocument();
    expect(getByText(/X \/ Twitter/)).toBeInTheDocument();
    unmount();
  });

  it("does not shift split/editorial hero copy off-screen when the slider is unset", () => {
    const { container, unmount } = renderSections([
      {
        id: "hero_01",
        type: "hero",
        variant: "split-left",
        props: { headline: "Stay in column" },
      },
    ]);
    const copy = container.querySelector(".site-flow-copy");
    expect(copy).toBeTruthy();
    expect((copy as HTMLElement).style.transform).toBe("translateX(0%)");
    expect((copy as HTMLElement).style.left).toBe("0%");
    unmount();
  });

  it("keeps footer facts and copyright without page links", () => {
    const { queryByText, getByText, unmount } = renderSections([
      {
        id: "footer_01",
        type: "footer",
        variant: "basic",
        props: {
          brandName: "Winery",
          links: [
            { label: "Home", href: "#hero_01" },
            { label: "Wines", href: "#services_01" },
            { label: "Our Story", href: "#about_01" },
          ],
          address: "1 Vine St",
          phone: "555-0100",
        },
      },
    ]);

    expect(queryByText("Home")).toBeNull();
    expect(queryByText("Wines")).toBeNull();
    expect(queryByText("Our Story")).toBeNull();
    expect(getByText("Location")).toBeInTheDocument();
    expect(queryByText("Social")).toBeNull();
    expect(getByText("© Winery")).toBeInTheDocument();
    const facts = document.querySelector("[data-footer-facts]");
    expect(facts?.className).toMatch(/grid-cols-2/);
    unmount();
  });

  it("places footer brand and details across the full rail", () => {
    const { container, unmount } = renderSections([
      {
        id: "footer_01",
        type: "footer",
        variant: "mega-columns",
        props: {
          brandName: "Winery",
          brandOffsetX: 0,
          brandOffsetY: 50,
          textOffsetX: 100,
          textOffsetY: 50,
          address: "1 Vine St",
          email: "WineryWW@gmail.com",
        },
      },
    ]);
    const stage = container.querySelector(".site-footer-stage") as HTMLElement;
    expect(stage).toBeTruthy();
    expect(Number.parseFloat(stage.style.minHeight)).toBeLessThan(9);
    const copies = container.querySelectorAll(".site-overlay-copy");
    expect(copies.length).toBe(2);
    expect(copies[0].classList.contains("site-place-free")).toBe(true);
    expect((copies[0] as HTMLElement).style.left).toBe("0%");
    expect((copies[0] as HTMLElement).style.transform).toBe(
      "translate(-0%, -50%)",
    );
    expect((copies[1] as HTMLElement).style.left).toBe("100%");
    expect((copies[1] as HTMLElement).style.transform).toBe(
      "translate(-100%, -50%)",
    );
    const email = container.querySelector("[data-footer-email]");
    expect(email?.querySelector("wbr")).toBeTruthy();
    expect(email?.textContent).toBe("WineryWW@gmail.com");
    unmount();
  });
});
