import { describe, expect, it } from "vitest";
import {
  TEXT_SIZE_SCALE_MAX,
  navBrandFontSize,
  navTextSizeRem,
  normalizeSizeScale,
  normalizeTextSizeScale,
  overlayCopyStyle,
  overlayHeadingFontSize,
  sectionHeadingFontSize,
  textOffsetStyle,
} from "@/lib/fonts/site-fonts";

/** Evaluate a `clamp(min, preferred, max)` or plain `Xrem` at a container width (in rem). */
function evalFontRem(css: string, containerRem: number): number {
  const plain = css.match(/^([\d.]+)rem$/);
  if (plain) return Number(plain[1]);

  const clampMatch = css.match(/^clamp\(([\d.]+)rem,\s*(.+),\s*([\d.]+)rem\)$/);
  if (!clampMatch) throw new Error(`unexpected font-size: ${css}`);

  const min = Number(clampMatch[1]);
  const max = Number(clampMatch[3]);
  const expr = clampMatch[2].trim();

  const cqwOnly = expr.match(/^([\d.]+)cqw$/);
  let preferred: number;
  if (cqwOnly) {
    preferred = (Number(cqwOnly[1]) / 100) * containerRem;
  } else {
    const calc = expr.match(/^calc\(([\d.]+)cqw\s*([+-])\s*([\d.]+)rem\)$/);
    if (!calc) throw new Error(`unexpected clamp middle: ${expr}`);
    const slope = (Number(calc[1]) / 100) * containerRem;
    const offset = Number(calc[3]);
    preferred = calc[2] === "+" ? slope + offset : slope - offset;
  }

  return Math.min(max, Math.max(min, preferred));
}

describe("heading & navbar fluid size scales", () => {
  it("goes up to 60 for text size sliders (layout sliders stay at 10)", () => {
    expect(TEXT_SIZE_SCALE_MAX).toBe(60);
    expect(normalizeTextSizeScale(30, 5)).toBe(30);
    expect(normalizeTextSizeScale(60, 5)).toBe(60);
    expect(normalizeTextSizeScale(99, 5)).toBe(60);
    expect(normalizeSizeScale(20, 5)).toBe(10);
  });

  it("keeps the original 1–10 sizes unchanged and makes the top end much bigger", () => {
    // 64rem = 1024px (.site-rail desktop width)
    expect(evalFontRem(sectionHeadingFontSize(5), 64)).toBeCloseTo(2.4, 2);
    expect(evalFontRem(sectionHeadingFontSize(10), 64)).toBeCloseTo(3.7, 2);
    expect(evalFontRem(sectionHeadingFontSize(30), 64)).toBeGreaterThan(12);
    expect(evalFontRem(sectionHeadingFontSize(60), 64)).toBeGreaterThan(
      evalFontRem(sectionHeadingFontSize(30), 64),
    );
  });

  it("every slider step makes section headings bigger on desktop rail", () => {
    let prev = 0;
    for (let n = 1; n <= TEXT_SIZE_SCALE_MAX; n += 1) {
      const rem = evalFontRem(sectionHeadingFontSize(n), 64);
      expect(rem).toBeGreaterThan(prev);
      prev = rem;
    }
  });

  it("every slider step makes hero/overlay headings bigger on desktop rail", () => {
    let prev = 0;
    for (let n = 1; n <= TEXT_SIZE_SCALE_MAX; n += 1) {
      const rem = evalFontRem(overlayHeadingFontSize(n), 64);
      expect(rem).toBeGreaterThan(prev);
      prev = rem;
    }
  });

  it("keeps phone headings readable and prevents extreme display overflow at 390px", () => {
    // 24.375rem = 390px phone viewport
    const defaultHero = evalFontRem(overlayHeadingFontSize(5), 24.375);
    const maxHero = evalFontRem(
      overlayHeadingFontSize(TEXT_SIZE_SCALE_MAX),
      24.375,
    );
    expect(defaultHero).toBeGreaterThanOrEqual(1.75);
    expect(defaultHero).toBeLessThanOrEqual(2.2);
    // Extreme desktop sizes scale down so they still fit on a phone
    expect(maxHero).toBeGreaterThan(defaultHero);
    expect(maxHero).toBeLessThanOrEqual(6);
  });

  it("scales navbar brand down on phones so hero stays larger, while matching desktop exact rem", () => {
    // Desktop nav rail = 90rem (1440px)
    for (const n of [1, 5, 10]) {
      const desktopBrand = evalFontRem(navBrandFontSize(n), 90);
      expect(desktopBrand).toBeCloseTo(parseFloat(navTextSizeRem(n)), 2);
    }
    // Phone 390px (24.375rem): navbar brand stays compact (< hero h1)
    const phoneBrand = evalFontRem(navBrandFontSize(5), 24.375);
    const phoneHero = evalFontRem(overlayHeadingFontSize(5), 24.375);
    expect(phoneBrand).toBeLessThan(phoneHero);
    expect(phoneBrand).toBeGreaterThanOrEqual(1.0);
    expect(phoneBrand).toBeLessThanOrEqual(1.3);
  });

  it("maps Left↔Right 0–100 across the parent, with 50 as rest", () => {
    const rest = textOffsetStyle(50);
    const left = textOffsetStyle(0);
    const right = textOffsetStyle(100);
    expect(rest.left).toBe("0%");
    expect(rest.transform).toBe("translateX(0%)");
    expect(left.left).toBe("-100%");
    expect(left.transform).toBe("translateX(100%)");
    expect(right.left).toBe("100%");
    expect(right.transform).toBe("translateX(-100%)");
    expect(rest.width).toBe("fit-content");
  });

  it("places overlay copy on the full photo, 0 left / 100 right", () => {
    const rest = overlayCopyStyle(50, 50);
    const left = overlayCopyStyle(0, 50);
    const right = overlayCopyStyle(100, 50);
    expect(rest.left).toBe("50%");
    expect(rest.transform).toBe("none");
    expect(rest.width).toBe("min(28rem, 38%)");
    expect(left.left).toBe("0%");
    expect(overlayCopyStyle(56, 50).left).toBe("56%");
    expect(overlayCopyStyle(64, 50).left).toBe("62%");
    expect(right.left).toBe("62%");
    expect(right.width).toBe("min(28rem, 38%)");
    const footerRight = overlayCopyStyle(100, 50, { pinToRail: false });
    expect(footerRight.left).toBe("100%");
    expect(footerRight.transform).toBe("translate(-100%, -50%)");
  });
});
