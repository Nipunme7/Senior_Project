import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NavbarSection } from "@/components/site-sections/NavbarSection";
import { HeroSection } from "@/components/site-sections/HeroSection";
import { MediaBand } from "@/components/site-sections/MediaBand";
import { CTASection } from "@/components/site-sections/CTASection";
import { ContactSection } from "@/components/site-sections/ContactSection";
import { SectionEditor } from "@/components/owner/SectionEditor";
import type {
  ContactSectionConfig,
  CtaSectionConfig,
  HeroSectionConfig,
  MediaAsset,
  NavbarSectionConfig,
  ThemeConfig,
} from "@/lib/types/website-config";
import { SITE_COMPOSITION_MIN_WIDTH } from "@/lib/preview/site-composition";

const theme: ThemeConfig = {
  style: "luxury",
  primaryColor: "#1a1a1a",
  secondaryColor: "#f4efe7",
  accentColor: "#6b1f2f",
};

/**
 * Shared phone schema every generated site must follow.
 * Tablet+ (md / 768) uses the scaled 1440 composition instead.
 */
describe("phone layout schema", () => {
  it("uses the Tailwind md breakpoint as the phone / tablet split", () => {
    expect(SITE_COMPOSITION_MIN_WIDTH).toBe(768);
  });

  it("navbar exposes hamburger + Visit and keeps desktop links md-only", () => {
    const section: NavbarSectionConfig = {
      id: "navbar_01",
      type: "navbar",
      variant: "transparent-overlay",
      props: {
        brandName: "Winneshiek Wildberry Winery",
        links: [{ label: "Home", href: "#hero_01" }],
        ctaLabel: "Visit",
        ctaHref: "#contact_01",
      },
    };
    const { container } = render(
      <NavbarSection
        id={section.id}
        type={section.type}
        variant={section.variant}
        props={section.props}
        media={[]}
        theme={theme}
      />,
    );

    expect(screen.getByRole("link", { name: "Visit" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /open menu/i }),
    ).toBeInTheDocument();
    const desktopNav = container.querySelector('nav[aria-label="Global"]');
    expect(desktopNav?.className).toMatch(/hidden/);
    expect(desktopNav?.className).toMatch(/md:flex/);
    const menuBtn = screen.getByRole("button", { name: /open menu/i });
    expect(menuBtn.className).toMatch(/md:hidden/);

    // Phone: the solid CTA is hidden in the bar (it lives in the hamburger menu).
    const barCta = screen.getByRole("link", { name: "Visit" });
    expect(barCta.className).toMatch(/\bhidden\b/);
    expect(barCta.className).toMatch(/md:inline-flex/);

    // Brand allows clean wrapping on phones instead of single-line ellipsis truncation.
    const brandSpan = screen.getByText("Winneshiek Wildberry Winery");
    expect(brandSpan.className).not.toMatch(/\btruncate\b/);
    expect(brandSpan.className).toMatch(/break-words/);
  });

  it("hero CTAs use natural auto-width buttons that sit side-by-side and wrap cleanly", () => {
    const section: HeroSectionConfig = {
      id: "hero_01",
      type: "hero",
      variant: "centered",
      props: {
        headline: "Test",
        subheadline: "Hi",
        ctaLabel: "Contact us",
        ctaHref: "#contact_01",
        secondaryCtaLabel: "Learn More",
        secondaryCtaHref: "#about_01",
      },
    };
    const { container } = render(
      <HeroSection
        id={section.id}
        type={section.type}
        variant={section.variant}
        props={section.props}
        media={[]}
        theme={theme}
      />,
    );
    const row = container.querySelector("[data-hero-cta-row]");
    expect(row).not.toBeNull();
    expect(row?.className).toMatch(/flex-wrap/);
    expect(row?.className).toMatch(/justify-center/);

    // Buttons must NOT stretch to full width automatically on mobile, and stay >= 44px touch targets.
    const primary = screen.getByRole("link", { name: "Contact us" });
    const secondary = screen.getByRole("link", { name: "Learn More" });
    expect(primary.className.split(/\s+/)).not.toContain("w-full");
    expect(secondary.className.split(/\s+/)).not.toContain("w-full");
    expect(primary.style.minHeight).toBe("2.75rem");
    expect(secondary.style.minHeight).toBe("2.75rem");
  });

  it("MediaBand swaps optional phone art below md and keeps desktop from md", () => {
    const { container } = render(
      <MediaBand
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
      />,
    );
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(2);
    expect(imgs[0]?.getAttribute("data-media-role")).toBe("mobile");
    expect(imgs[0]?.className).toMatch(/site-media-band__img--mobile/);
    expect(imgs[0]?.className).toMatch(/md:hidden/);
    expect(imgs[1]?.getAttribute("data-media-role")).toBe("desktop");
    expect(imgs[1]?.className).toMatch(/site-media-band__img--desktop/);
    expect(imgs[1]?.className).toMatch(/hidden/);
    expect(imgs[1]?.className).toMatch(/md:block/);
  });

  it("MediaBand applies section height to the photo band, not only padding", () => {
    const { container } = render(
      <MediaBand
        desktop={{
          id: "d1",
          type: "image",
          url: "https://example.com/desktop.jpg",
          alt: "Desktop",
        }}
        sectionHeight={2}
      />,
    );
    const band = container.querySelector(".site-media-band");
    expect(band?.className).toMatch(/site-media-band--h/);
    expect(band?.getAttribute("data-band-h")).toBe("true");
    expect(band?.getAttribute("style") ?? "").toMatch(/--site-media-band-aspect/);
  });

  it("CTASection and ContactSection swap phone-only photos strictly below md", () => {
    const desktopAsset: MediaAsset = {
      id: "d1",
      type: "image",
      url: "https://example.com/desktop.jpg",
      alt: "Desktop photo",
    };
    const mobileAsset: MediaAsset = {
      id: "m1",
      type: "image",
      url: "https://example.com/phone.jpg",
      alt: "Phone photo",
    };

    const ctaSection: CtaSectionConfig = {
      id: "cta_01",
      type: "cta",
      variant: "image-background",
      props: { heading: "Book a tasting", ctaLabel: "Reserve" },
    };
    const { container: ctaContainer } = render(
      <CTASection
        id={ctaSection.id}
        type={ctaSection.type}
        variant={ctaSection.variant}
        props={ctaSection.props}
        media={[desktopAsset]}
        mobileMedia={[mobileAsset]}
        theme={theme}
      />,
    );
    expect(
      ctaContainer.querySelector('img[data-media-role="mobile"]')?.getAttribute("src"),
    ).toBe(mobileAsset.url);
    expect(
      ctaContainer.querySelector('img[data-media-role="desktop"]')?.getAttribute("src"),
    ).toBe(desktopAsset.url);

    const contactSection: ContactSectionConfig = {
      id: "contact_01",
      type: "contact",
      variant: "split",
      props: { heading: "Visit us", address: "100 Main St" },
    };
    const { container: contactContainer } = render(
      <ContactSection
        id={contactSection.id}
        type={contactSection.type}
        variant={contactSection.variant}
        props={contactSection.props}
        media={[desktopAsset]}
        mobileMedia={[mobileAsset]}
        theme={theme}
      />,
    );
    expect(
      contactContainer.querySelector('img[data-media-role="mobile"]')?.getAttribute("src"),
    ).toBe(mobileAsset.url);
    expect(
      contactContainer.querySelector('img[data-media-role="desktop"]')?.getAttribute("src"),
    ).toBe(desktopAsset.url);
  });

  it("SectionEditor phone-only selection and upload never change desktop/laptop/tablet mediaIds", async () => {
    const mediaById: Record<string, MediaAsset> = {
      desktop_1: {
        id: "desktop_1",
        type: "image",
        url: "https://example.com/desktop.jpg",
        alt: "Vineyard wide",
      },
      phone_1: {
        id: "phone_1",
        type: "image",
        url: "https://example.com/phone.jpg",
        alt: "Portrait glass",
      },
    };
    const hero: HeroSectionConfig = {
      id: "hero_01",
      type: "hero",
      variant: "fullscreen-image",
      mediaIds: ["desktop_1"],
      props: { headline: "Welcome" },
    };

    const drafts: HeroSectionConfig[] = [];
    const onUploadFiles = vi.fn(async () => ["uploaded_phone_2"]);

    const { container } = render(
      <SectionEditor
        section={hero}
        mediaById={mediaById}
        previewDevice="mobile"
        onCancel={() => {}}
        onSave={() => {}}
        onUploadFiles={onUploadFiles}
        onDraftChange={(next) => drafts.push(next as HeroSectionConfig)}
      />,
    );

    // In mobile preview, the desktop photo picker is hidden so taps cannot
    // overwrite tablet/laptop/desktop photos.
    const text = container.textContent ?? "";
    expect(text).toContain("Phone photo");
    expect(text).not.toContain("Desktop, laptop & tablet photo");

    // Selecting a phone-only photo updates mobileMediaIds ONLY — desktop mediaIds stay untouched.
    const phoneChoice = screen.getAllByRole("button", {
      name: /Portrait glass/i,
    })[0]!;
    fireEvent.click(phoneChoice);
    expect(drafts.at(-1)?.mobileMediaIds).toEqual(["phone_1"]);
    expect(drafts.at(-1)?.mediaIds).toEqual(["desktop_1"]);

    // Uploading via "Upload a phone photo" updates mobileMediaIds ONLY — desktop mediaIds stay untouched.
    const phoneUploadLabel = screen.getByText(/Upload a phone photo/i);
    const phoneInput = phoneUploadLabel.parentElement?.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    expect(phoneInput).not.toBeNull();
    const fakeFile = new File(["img"], "portrait.jpg", { type: "image/jpeg" });
    fireEvent.change(phoneInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(drafts.at(-1)?.mobileMediaIds).toEqual(["uploaded_phone_2"]);
    });
    expect(drafts.at(-1)?.mediaIds).toEqual(["desktop_1"]);

    // Clicking "Use same as desktop" clears mobileMediaIds without touching mediaIds.
    fireEvent.click(screen.getByRole("button", { name: /Use same as desktop/i }));
    expect(drafts.at(-1)?.mobileMediaIds).toBeUndefined();
    expect(drafts.at(-1)?.mediaIds).toEqual(["desktop_1"]);
  });

  it("phone photo selection does not replace a desktop video", async () => {
    const mediaById: Record<string, MediaAsset> = {
      desktop_clip: {
        id: "desktop_clip",
        type: "video",
        url: "https://example.com/hero.mp4",
        alt: "Harvest clip",
      },
      desktop_still: {
        id: "desktop_still",
        type: "image",
        url: "https://example.com/desktop.jpg",
        alt: "Vineyard wide",
      },
      phone_1: {
        id: "phone_1",
        type: "image",
        url: "https://example.com/phone.jpg",
        alt: "Portrait glass",
      },
    };
    const hero: HeroSectionConfig = {
      id: "hero_01",
      type: "hero",
      variant: "video-background",
      mediaIds: ["desktop_clip", "desktop_still"],
      props: { headline: "Welcome" },
    };
    const drafts: HeroSectionConfig[] = [];

    render(
      <SectionEditor
        section={hero}
        mediaById={mediaById}
        previewDevice="mobile"
        onCancel={() => {}}
        onSave={() => {}}
        onDraftChange={(next) => drafts.push(next as HeroSectionConfig)}
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: /Portrait glass/i })[0]!);
    expect(drafts.at(-1)?.mobileMediaIds).toEqual(["phone_1"]);
    expect(drafts.at(-1)?.mediaIds).toEqual(["desktop_clip", "desktop_still"]);
    expect(drafts.at(-1)?.variant).toBe("video-background");
  });
});
