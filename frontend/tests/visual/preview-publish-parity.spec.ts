import { expect, test, type Page } from "@playwright/test";
import {
  PREVIEW_FRAME_PATH,
  PREVIEW_VIEWPORTS,
  SITECRAFT_PREVIEW_UPDATE,
} from "../../lib/preview/mobile-preview-protocol";
import {
  RESPONSIVE_FIXTURES,
  RESPONSIVE_TEST_MEDIA,
} from "./responsive-fixtures";

/**
 * Preview ↔ published parity gate:
 * 1. Device viewport presets stay locked to the WYSIWYG spec.
 * 2. Rendering a site inside a 390x844 isolated iframe inside a 1440x900
 *    desktop builder page produces the EXACT same computed layout, font sizes,
 *    button sizes, and scrollWidth as opening the site directly at 390x844.
 * 3. Optional live `/site/[slug]` check when PLAYWRIGHT_PUBLISHED_SLUG is set.
 */

const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440, 1920] as const;

async function waitForSitePaint(page: Page) {
  await page.waitForLoadState("load");
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await page.waitForTimeout(250);
}

test.describe("preview viewport contracts", () => {
  test("device presets match the WYSIWYG spec", () => {
    expect(PREVIEW_VIEWPORTS.map((v) => [v.id, v.width, v.height])).toEqual([
      ["desktop", 1440, 900],
      ["laptop", 1280, 800],
      ["tablet", 768, 1024],
      ["mobile", 390, 844],
    ]);
  });

  test("preview-frame route is reachable for iframe isolation", async ({
    page,
  }) => {
    const response = await page.goto(PREVIEW_FRAME_PATH);
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByText(/Loading preview/i)).toBeVisible();
  });

  test("390px isolated preview iframe matches direct 390px mobile viewport", async ({
    page,
    browser,
  }) => {
    const fixture = RESPONSIVE_FIXTURES[0]!;

    // 1. Direct 390x844 mobile viewport (same viewport as published site on a phone)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PREVIEW_FRAME_PATH, { waitUntil: "load" });
    await expect
      .poll(
        () =>
          page.evaluate(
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
          ),
        { timeout: 10_000, intervals: [100, 150, 250] },
      )
      .toBe(true);
    await expect(page.locator(".site-shell")).toBeVisible();
    await page.waitForTimeout(200);

    const directMetrics = await page.evaluate(() => {
      const h1 = document.querySelector("h1")!;
      const brand = document.querySelector("header a span")!;
      const btns = [...document.querySelectorAll("[data-hero-cta-row] a")];
      return {
        scrollWidth: document.documentElement.scrollWidth,
        h1Font: parseFloat(getComputedStyle(h1).fontSize),
        brandFont: parseFloat(getComputedStyle(brand).fontSize),
        btnWidths: btns.map((b) => Math.round(b.getBoundingClientRect().width)),
        btnHeights: btns.map((b) => Math.round(b.getBoundingClientRect().height)),
        mode: document.querySelector<HTMLElement>(".site-composition-outer")?.dataset
          .composition,
      };
    });

    // 2. Desktop 1440x900 host hosting a 390x844 isolated iframe (DeviceSitePreview model)
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const hostPage = await desktopCtx.newPage();
    await hostPage.goto(PREVIEW_FRAME_PATH);
    await hostPage.setContent(
      `<iframe id="preview" src="${PREVIEW_FRAME_PATH}" style="width:390px;height:844px;border:0;transform:scale(0.8);transform-origin:top left;"></iframe>`,
    );

    const iframeEl = hostPage.locator("#preview");
    await expect(iframeEl).toBeVisible();
    const frame = hostPage.frameLocator("#preview");

    await expect
      .poll(
        async () => {
          await hostPage.evaluate(
            ({ updateType, config, mediaById }) => {
              const iframe = document.getElementById("preview") as HTMLIFrameElement | null;
              iframe?.contentWindow?.postMessage(
                { type: updateType, config, mediaById },
                window.location.origin,
              );
            },
            {
              updateType: SITECRAFT_PREVIEW_UPDATE,
              config: fixture.config,
              mediaById: RESPONSIVE_TEST_MEDIA,
            },
          );
          return frame.locator(".site-shell").isVisible();
        },
        { timeout: 10_000, intervals: [150, 250, 400] },
      )
      .toBe(true);

    await expect(frame.locator(".site-shell")).toBeVisible({ timeout: 10_000 });
    await hostPage.waitForTimeout(200);

    const iframeMetrics = await frame.locator("body").evaluate(() => {
      const h1 = document.querySelector("h1")!;
      const brand = document.querySelector("header a span")!;
      const btns = [...document.querySelectorAll("[data-hero-cta-row] a")];
      return {
        scrollWidth: document.documentElement.scrollWidth,
        h1Font: parseFloat(getComputedStyle(h1).fontSize),
        brandFont: parseFloat(getComputedStyle(brand).fontSize),
        // Offset width/height measure unscaled layout inside the iframe
        btnWidths: btns.map((b) => Math.round((b as HTMLElement).offsetWidth)),
        btnHeights: btns.map((b) => Math.round((b as HTMLElement).offsetHeight)),
        mode: document.querySelector<HTMLElement>(".site-composition-outer")?.dataset
          .composition,
      };
    });

    await desktopCtx.close();

    // Isolated 390px preview iframe inside 1440px desktop MUST match direct 390px mobile
    expect(iframeMetrics.mode).toBe("fluid");
    expect(iframeMetrics.scrollWidth).toBe(directMetrics.scrollWidth);
    expect(iframeMetrics.h1Font).toBeCloseTo(directMetrics.h1Font, 1);
    expect(iframeMetrics.brandFont).toBeCloseTo(directMetrics.brandFont, 1);
    expect(iframeMetrics.btnWidths).toEqual(directMetrics.btnWidths);
    expect(iframeMetrics.btnHeights).toEqual(directMetrics.btnHeights);
  });
});

test.describe("published site viewports", () => {
  const slug = process.env.PLAYWRIGHT_PUBLISHED_SLUG;

  test.skip(!slug, "Set PLAYWRIGHT_PUBLISHED_SLUG to verify a live published site");

  for (const width of WIDTHS) {
    test(`published site has zero overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(`/site/${slug}`);
      expect(response?.ok()).toBeTruthy();
      await waitForSitePaint(page);
      await expect(page.locator(".site-shell")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }
});
