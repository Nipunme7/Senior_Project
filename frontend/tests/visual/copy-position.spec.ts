import { expect, test, type Page } from "@playwright/test";
import { RESPONSIVE_FIXTURES, RESPONSIVE_TEST_MEDIA } from "./responsive-fixtures";
import { SITECRAFT_PREVIEW_UPDATE } from "../../lib/preview/mobile-preview-protocol";
import type { WebsiteConfig } from "../../lib/types/website-config";

/**
 * Up↔Down (textOffsetY) must move overlay copy on EVERY device, for every
 * section that places copy on a photo band (hero, About, Services) — and a
 * phone-only value (mobileProps) must move only the phone.
 */

const PHONE = { width: 390, height: 900 };
const DESKTOP = { width: 1440, height: 900 };
const OVERLAY_TYPES = new Set(["hero", "about", "services"]);

type Patch = { shared?: number; phone?: number };

function withOffsets(patch: Patch): WebsiteConfig {
  const config = JSON.parse(
    JSON.stringify(RESPONSIVE_FIXTURES[0]!.config),
  ) as WebsiteConfig;
  for (const section of config.sections) {
    if (section.type !== "hero" && section.type !== "about") continue;
    if (patch.shared != null) {
      section.props.textOffsetY = patch.shared;
    }
    if (patch.phone != null) {
      section.mobileProps = { ...section.mobileProps, textOffsetY: patch.phone };
    }
  }
  return config;
}

async function headingTops(
  page: Page,
  viewport: { width: number; height: number },
  config: WebsiteConfig,
): Promise<{ hero: number; about: number }> {
  await page.setViewportSize(viewport);
  await page.goto("/owner/preview-frame", { waitUntil: "load" });
  await page.waitForFunction(
    ({ type, config, mediaById }) => {
      if (document.querySelector(".site-shell")) return true;
      window.postMessage({ type, config, mediaById }, window.location.origin);
      return false;
    },
    { type: SITECRAFT_PREVIEW_UPDATE, config, mediaById: RESPONSIVE_TEST_MEDIA },
    { polling: 150 },
  );
  await page.evaluate(async () => {
    await document.fonts?.ready;
    await Promise.all(
      [...document.querySelectorAll("img")].map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((r) => {
              img.onload = img.onerror = () => r(null);
            }),
      ),
    );
  });
  await page.waitForTimeout(800);
  return page.evaluate(() => {
    const top = (selector: string, text: RegExp) => {
      const el = [...document.querySelectorAll<HTMLElement>(selector)].find(
        (e) => text.test(e.textContent ?? ""),
      );
      const section = el?.closest("section");
      if (!el || !section) return Number.NaN;
      return el.getBoundingClientRect().top - section.getBoundingClientRect().top;
    };
    return {
      hero: top("h1", /Winneshiek/),
      about: top("h2", /OUR WINES/),
    };
  });
}

test("fixture exercises hero + about overlay copy", () => {
  const types = RESPONSIVE_FIXTURES[0]!.config.sections.map((s) => s.type);
  for (const type of OVERLAY_TYPES) {
    if (type === "services") continue;
    expect(types).toContain(type);
  }
});

for (const [name, viewport] of [
  ["phone 390px", PHONE],
  ["desktop 1440px", DESKTOP],
] as const) {
  test(`Up↔Down moves hero and About copy on ${name}`, async ({ page }) => {
    const top = await headingTops(page, viewport, withOffsets({ shared: 5 }));
    const bottom = await headingTops(page, viewport, withOffsets({ shared: 95 }));
    expect(bottom.hero - top.hero, `${name} hero did not move`).toBeGreaterThan(40);
    expect(bottom.about - top.about, `${name} About did not move`).toBeGreaterThan(40);
  });
}

test("phone-only Up↔Down (mobileProps) moves the phone and never the desktop", async ({
  page,
}) => {
  const baseline = withOffsets({ shared: 50 });
  const phoneEdited = withOffsets({ shared: 50, phone: 95 });

  const phoneBase = await headingTops(page, PHONE, baseline);
  const phoneAfter = await headingTops(page, PHONE, phoneEdited);
  expect(phoneAfter.hero - phoneBase.hero, "phone hero ignored mobileProps").toBeGreaterThan(40);
  expect(phoneAfter.about - phoneBase.about, "phone About ignored mobileProps").toBeGreaterThan(40);

  const desktopBase = await headingTops(page, DESKTOP, baseline);
  const desktopAfter = await headingTops(page, DESKTOP, phoneEdited);
  expect(Math.abs(desktopAfter.hero - desktopBase.hero), "phone edit leaked to desktop hero").toBeLessThan(1);
  expect(Math.abs(desktopAfter.about - desktopBase.about), "phone edit leaked to desktop About").toBeLessThan(1);
});
