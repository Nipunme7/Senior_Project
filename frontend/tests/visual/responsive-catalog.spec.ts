import { expect, test, type Page } from "@playwright/test";
import {
  RESPONSIVE_FIXTURES,
  RESPONSIVE_TEST_MEDIA,
  type ResponsiveFixture,
} from "./responsive-fixtures";
import { SITECRAFT_PREVIEW_UPDATE } from "../../lib/preview/mobile-preview-protocol";

/**
 * Platform-wide responsive & layout integrity suite across all 8 required
 * viewports (320px → 1920px) and representative catalog fixtures covering
 * every section type, theme, image ratio, and content edge case.
 */

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

async function renderFixtureInPreviewFrame(page: Page, fixture: ResponsiveFixture) {
  const res = await page.goto("/owner/preview-frame", { waitUntil: "load" });
  expect(res?.ok()).toBeTruthy();

  // Retry postMessage until React hydrates OwnerPreviewFramePage and mounts .site-shell.
  await expect
    .poll(
      async () => {
        return page.evaluate(
          ({ type, config, mediaById }) => {
            if (document.querySelector(".site-shell")) return true;
            window.postMessage({ type, config, mediaById }, window.location.origin);
            return Boolean(document.querySelector(".site-shell"));
          },
          {
            type: SITECRAFT_PREVIEW_UPDATE,
            config: fixture.config,
            mediaById: RESPONSIVE_TEST_MEDIA,
          },
        );
      },
      { timeout: 10_000, intervals: [100, 150, 250] },
    )
    .toBe(true);

  await expect(page.locator(".site-shell")).toBeVisible({ timeout: 10_000 });
  // Wait for images, fonts, and ResizeObserver/SiteCompositionLock to settle.
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const imgs = [...document.querySelectorAll("img")];
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            }),
      ),
    );
  });
  await page.waitForTimeout(150);
}

interface LayoutReport {
  innerWidth: number;
  scrollWidth: number;
  compositionMode: string | null;
  brand: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
    fontSize: number;
  } | null;
  hamburger: {
    visible: boolean;
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
  } | null;
  desktopNavVisible: boolean;
  heroH1: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
    fontSize: number;
  } | null;
  heroBounds: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  } | null;
  heroButtons: Array<{
    text: string;
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
  }>;
  overlayMediaHeadings: Array<{
    text: string;
    headingTop: number;
    headingBottom: number;
    sectionTop: number;
    sectionBottom: number;
  }>;
  sectionBounds: Array<{
    id: string;
    tag: string;
    isOverlayNav: boolean;
    top: number;
    bottom: number;
  }>;
  swappedImages: Array<{
    role: "mobile" | "desktop";
    alt: string;
    display: string;
    width: number;
    height: number;
  }>;
  /** Computed colour of the "TASTING FLIGHTS" heading (null when absent). */
  phoneStyleProbe: string | null;
  containBandPhotos: Array<{
    alt: string;
    display: string;
    width: number;
    height: number;
    naturalWidth: number;
    naturalHeight: number;
  }>;
}

async function inspectLayout(page: Page): Promise<LayoutReport> {
  return page.evaluate(() => {
    const rect = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        fontSize: parseFloat(getComputedStyle(el).fontSize),
      };
    };

    const outer = document.querySelector<HTMLElement>(".site-composition-outer");
    const brandEl = document.querySelector("header a span");
    const menuBtn = document.querySelector<HTMLElement>(
      'header button[aria-controls]',
    );
    const desktopNav = document.querySelector<HTMLElement>(
      'header nav[aria-label="Global"]',
    );
    const h1El = document.querySelector("h1");
    const heroSection = h1El?.closest("section") ?? null;
    const heroBtnEls = [...document.querySelectorAll<HTMLElement>("[data-hero-cta-row] a")];

    const overlayMediaHeadings = [
      ...document.querySelectorAll<HTMLElement>('.site-media-band[data-has-copy="true"]'),
    ]
      .map((section) => {
        const heading = section.querySelector("h1, h2");
        if (!heading) return null;
        const hr = heading.getBoundingClientRect();
        const sr = section.getBoundingClientRect();
        return {
          text: (heading.textContent ?? "").trim(),
          headingTop: hr.top,
          headingBottom: hr.bottom,
          sectionTop: sr.top,
          sectionBottom: sr.bottom,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const sectionBounds = [
      ...document.querySelectorAll<HTMLElement>(".site-shell > .site-section-motion > *"),
    ].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.id || el.tagName,
        tag: el.tagName,
        isOverlayNav: el.classList.contains("site-nav-overlay"),
        top: r.top,
        bottom: r.bottom,
      };
    });

    const menuRect = menuBtn ? menuBtn.getBoundingClientRect() : null;
    const menuVisible =
      Boolean(menuBtn) &&
      getComputedStyle(menuBtn!).display !== "none" &&
      (menuRect?.width ?? 0) > 0;

    const desktopNavVisible =
      Boolean(desktopNav) &&
      getComputedStyle(desktopNav!).display !== "none" &&
      desktopNav!.getBoundingClientRect().width > 0;

    const swappedImages = [
      ...document.querySelectorAll<HTMLImageElement>(
        'img[data-media-role="mobile"], img[data-media-role="desktop"]',
      ),
    ].map((img) => {
      const r = img.getBoundingClientRect();
      return {
        role: img.dataset.mediaRole as "mobile" | "desktop",
        alt: img.alt,
        display: getComputedStyle(img).display,
        width: r.width,
        height: r.height,
      };
    });

    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      compositionMode: outer?.dataset.composition ?? null,
      brand: rect(brandEl),
      hamburger: menuRect
        ? {
            visible: menuVisible,
            left: menuRect.left,
            right: menuRect.right,
            top: menuRect.top,
            bottom: menuRect.bottom,
            width: menuRect.width,
            height: menuRect.height,
          }
        : null,
      desktopNavVisible,
      heroH1: rect(h1El),
      heroBounds: heroSection
        ? (() => {
            const r = heroSection.getBoundingClientRect();
            return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
          })()
        : null,
      heroButtons: heroBtnEls.map((a) => {
        const r = a.getBoundingClientRect();
        return {
          text: (a.textContent ?? "").trim(),
          left: r.left,
          right: r.right,
          top: r.top,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        };
      }),
      overlayMediaHeadings,
      sectionBounds,
      swappedImages,
      phoneStyleProbe: (() => {
        const el = [...document.querySelectorAll<HTMLElement>("h2")].find(
          (h) => (h.textContent ?? "").trim() === "TASTING FLIGHTS",
        );
        return el ? getComputedStyle(el).color : null;
      })(),
      containBandPhotos: [
        ...document.querySelectorAll<HTMLImageElement>(
          ".site-media-band--band.site-media-band--show-all img",
        ),
      ]
        .filter(
          (img) =>
            img.closest(".site-media-band__copy") === null &&
            !img.classList.contains("site-media-band__backdrop"),
        )
        .map((img) => {
          const r = img.getBoundingClientRect();
          return {
            alt: img.alt,
            display: getComputedStyle(img).display,
            width: r.width,
            height: r.height,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
          };
        }),
    };
  });
}

function assertLayoutIntegrity(
  report: LayoutReport,
  viewportWidth: number,
  fixture: ResponsiveFixture,
) {
  const isPhone = viewportWidth < 768;

  // 1. Zero horizontal overflow at every single viewport
  expect(
    report.scrollWidth,
    `${fixture.id} @ ${viewportWidth}px overflows horizontally`,
  ).toBeLessThanOrEqual(report.innerWidth + 1);

  // 2. Phone stays fluid; tablet+ (except exact 1440) scales 1440 composition
  if (isPhone) {
    expect(report.compositionMode).toBe("fluid");
  }

  // 3. Navbar checks: brand visible inside viewport, no overlap with hamburger
  expect(report.brand, `${fixture.id} @ ${viewportWidth}px missing brand`).not.toBeNull();
  if (report.brand) {
    expect(report.brand.left).toBeGreaterThanOrEqual(-1);
    expect(report.brand.right).toBeLessThanOrEqual(report.innerWidth + 1);
    expect(report.brand.height).toBeGreaterThan(0);
  }

  if (isPhone) {
    expect(report.desktopNavVisible).toBe(false);
    expect(report.hamburger?.visible).toBe(true);
    if (report.hamburger && report.brand) {
      expect(report.hamburger.width).toBeGreaterThanOrEqual(44);
      expect(report.hamburger.height).toBeGreaterThanOrEqual(44);
      expect(report.hamburger.right).toBeLessThanOrEqual(report.innerWidth + 1);
      // Brand and hamburger must never overlap horizontally
      const brandLeftOfMenu = report.brand.right <= report.hamburger.left + 1;
      const menuLeftOfBrand = report.hamburger.right <= report.brand.left + 1;
      expect(
        brandLeftOfMenu || menuLeftOfBrand,
        `brand (${report.brand.left}..${report.brand.right}) overlaps hamburger (${report.hamburger.left}..${report.hamburger.right})`,
      ).toBe(true);
    }
    // Hierarchy: hero h1 must never be smaller than the mobile navbar brand
    if (report.heroH1 && report.brand) {
      expect(report.heroH1.fontSize).toBeGreaterThanOrEqual(
        report.brand.fontSize - 0.5,
      );
    }
  } else {
    expect(report.desktopNavVisible).toBe(true);
    expect(report.hamburger?.visible ?? false).toBe(false);
  }

  // 4. Hero & buttons: contained, touch-friendly, non-overlapping, properly aligned
  expect(report.heroH1).not.toBeNull();
  if (report.heroH1 && report.heroBounds) {
    expect(report.heroH1.left).toBeGreaterThanOrEqual(-1);
    expect(report.heroH1.right).toBeLessThanOrEqual(report.innerWidth + 1);
    expect(report.heroH1.top).toBeGreaterThanOrEqual(report.heroBounds.top - 1);
    expect(report.heroH1.bottom).toBeLessThanOrEqual(report.heroBounds.bottom + 2);
    // On mobile with overlay nav, hero h1 must clear the navbar brand
    if (isPhone && report.brand) {
      expect(report.heroH1.top).toBeGreaterThanOrEqual(report.brand.bottom - 1);
    }
  }

  for (const btn of report.heroButtons) {
    expect(btn.left, `button "${btn.text}" clips left`).toBeGreaterThanOrEqual(-1);
    expect(btn.right, `button "${btn.text}" clips right`).toBeLessThanOrEqual(
      report.innerWidth + 1,
    );
    if (isPhone) {
      expect(btn.height, `button "${btn.text}" below 44px touch height`).toBeGreaterThanOrEqual(43.5);
    }
    if (report.heroBounds) {
      expect(
        btn.bottom,
        `button "${btn.text}" overflows hero bottom`,
      ).toBeLessThanOrEqual(report.heroBounds.bottom + 2);
    }
  }

  // Pairwise button overlap check
  for (let i = 0; i < report.heroButtons.length; i += 1) {
    for (let j = i + 1; j < report.heroButtons.length; j += 1) {
      const a = report.heroButtons[i]!;
      const b = report.heroButtons[j]!;
      const overlapX = a.left < b.right - 1 && b.left < a.right - 1;
      const overlapY = a.top < b.bottom - 1 && b.top < a.bottom - 1;
      expect(overlapX && overlapY, `buttons "${a.text}" and "${b.text}" overlap`).toBe(
        false,
      );
    }
  }

  // Dual centered hero buttons (e.g. "Contact us" + "Learn More") at 390px/430px:
  // must sit side-by-side (not stretched full-width) and symmetrically centered.
  if (
    fixture.expectCenteredDualHeroCtas &&
    (viewportWidth === 390 || viewportWidth === 430) &&
    report.heroButtons.length === 2
  ) {
    const [first, second] = report.heroButtons;
    expect(Math.abs(first!.top - second!.top)).toBeLessThanOrEqual(4);
    expect(first!.width).toBeLessThan(viewportWidth * 0.5);
    expect(second!.width).toBeLessThan(viewportWidth * 0.5);
    const leftMargin = first!.left;
    const rightMargin = report.innerWidth - second!.right;
    expect(Math.abs(leftMargin - rightMargin)).toBeLessThanOrEqual(8);
  }

  // 5. All overlay media-band headings stay strictly inside their photo band
  for (const item of report.overlayMediaHeadings) {
    expect(
      item.headingTop,
      `overlay heading "${item.text}" pokes above its band`,
    ).toBeGreaterThanOrEqual(item.sectionTop - 2);
    expect(
      item.headingBottom,
      `overlay heading "${item.text}" overflows below its band`,
    ).toBeLessThanOrEqual(item.sectionBottom + 2);
  }

  // 6. Non-overlay sibling sections never overlap vertically
  const inFlow = report.sectionBounds.filter((s) => !s.isOverlayNav);
  for (let i = 1; i < inFlow.length; i += 1) {
    const prev = inFlow[i - 1]!;
    const curr = inFlow[i]!;
    expect(
      curr.top,
      `section ${curr.id} overlaps previous section ${prev.id}`,
    ).toBeGreaterThanOrEqual(prev.bottom - 2);
  }

  // 6b. Phone: contain-mode content bands must show the whole photo (no crop).
  if (isPhone) {
    for (const photo of report.containBandPhotos) {
      if (photo.display === "none" || photo.naturalWidth === 0) continue;
      const renderedRatio = photo.height / photo.width;
      const naturalRatio = photo.naturalHeight / photo.naturalWidth;
      expect(
        Math.abs(renderedRatio - naturalRatio),
        `phone photo "${photo.alt}" is cropped (rendered ${photo.width}x${photo.height}, natural ${photo.naturalWidth}x${photo.naturalHeight})`,
      ).toBeLessThan(0.02);
    }
  }

  // 7. Phone-only photos (mobileMediaIds) show ONLY on phone (< 768px) and are
  // strictly hidden on tablet (768), laptop (1024/1280), desktop (1440), and ultrawide (1920).
  const hasPhoneOnlyMedia = fixture.config.sections.some(
    (s) => (s.mobileMediaIds?.length ?? 0) > 0,
  );
  if (hasPhoneOnlyMedia) {
    expect(
      report.swappedImages.length,
      `${fixture.id} declares mobileMediaIds but did not render mobile/desktop swap images`,
    ).toBeGreaterThanOrEqual(2);
  }
  for (const img of report.swappedImages) {
    if (isPhone) {
      if (img.role === "mobile") {
        expect(img.display, `phone photo "${img.alt}" must be visible on mobile`).not.toBe("none");
        expect(img.width, `phone photo "${img.alt}" has zero width on mobile`).toBeGreaterThan(0);
        expect(img.height, `phone photo "${img.alt}" has zero height on mobile`).toBeGreaterThan(0);
      } else {
        expect(img.display, `desktop photo "${img.alt}" must be hidden on mobile when phone photo exists`).toBe("none");
      }
    } else {
      if (img.role === "desktop") {
        expect(img.display, `desktop photo "${img.alt}" must be visible on tablet/laptop/desktop`).not.toBe("none");
        expect(img.width, `desktop photo "${img.alt}" has zero width on tablet+`).toBeGreaterThan(0);
        expect(img.height, `desktop photo "${img.alt}" has zero height on tablet+`).toBeGreaterThan(0);
      } else {
        expect(img.display, `phone-only photo "${img.alt}" must NEVER appear on tablet/laptop/desktop`).toBe("none");
      }
    }
  }

  // 8. Phone-only style (mobileProps) applies below 768px and NEVER on
  // tablet / laptop / desktop, which keep the shared props.
  const hasPhoneStyle = fixture.config.sections.some(
    (s) => Object.keys(s.mobileProps ?? {}).length > 0,
  );
  if (hasPhoneStyle) {
    expect(
      report.phoneStyleProbe,
      `${fixture.id} declares mobileProps but the probe heading was not found`,
    ).not.toBeNull();
    expect(
      report.phoneStyleProbe,
      isPhone
        ? "phone must use mobileProps (red)"
        : "tablet/laptop/desktop must keep shared props (green) — phone style leaked",
    ).toBe(isPhone ? "rgb(255, 0, 0)" : "rgb(0, 255, 0)");
  }
}

test.describe("platform-wide responsive catalog checks", () => {
  for (const fixture of RESPONSIVE_FIXTURES) {
    test.describe(fixture.id, () => {
      for (const viewport of VIEWPORTS) {
        test(`${viewport.width}x${viewport.height}`, async ({ page }) => {
          await page.setViewportSize(viewport);
          await renderFixtureInPreviewFrame(page, fixture);
          const report = await inspectLayout(page);
          assertLayoutIntegrity(report, viewport.width, fixture);

          // On 390px mobile, also verify the hamburger drawer opens cleanly inside viewport
          if (viewport.width === 390) {
            const menuBtn = page.locator('header button[aria-controls]');
            await menuBtn.click();
            const mobileNav = page.locator('nav[aria-label="Mobile"]');
            await expect(mobileNav).toBeVisible();
            const box = await mobileNav.boundingBox();
            expect(box).not.toBeNull();
            expect(box!.x).toBeGreaterThanOrEqual(0);
            expect(box!.x + box!.width).toBeLessThanOrEqual(391);
          }
        });
      }
    });
  }
});
