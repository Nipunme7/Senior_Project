import { describe, expect, it } from "vitest";
import {
  footerStageMinRem,
  mediaBandAspectRatio,
  mediaBandHeightStyle,
  normalizeSectionHeight,
  sectionPadProps,
  sectionPadYRem,
} from "@/components/site-sections/mit-ui";

describe("section height", () => {
  it("keeps 5 as the original default and lets 1 go much shorter", () => {
    expect(normalizeSectionHeight(undefined)).toBe(5);
    expect(sectionPadYRem(5)).toBe("5.00rem");
    expect(Number.parseFloat(sectionPadYRem(1))).toBeLessThan(1);
    expect(Number.parseFloat(sectionPadYRem(10))).toBeGreaterThan(
      Number.parseFloat(sectionPadYRem(5)),
    );
  });

  it("does not apply rem padding until the owner sets a value", () => {
    expect(sectionPadProps(undefined).style).toBeUndefined();
    expect(sectionPadProps(3).style?.paddingTop).toBe(sectionPadYRem(3));
  });

  it("starts the footer compact and only grows when the slider goes up", () => {
    expect(Number.parseFloat(footerStageMinRem(undefined))).toBe(
      Number.parseFloat(footerStageMinRem(1)),
    );
    expect(Number.parseFloat(footerStageMinRem(1))).toBeLessThan(9);
    expect(Number.parseFloat(footerStageMinRem(10))).toBeGreaterThan(35);
  });

  it("shortens full-bleed photo bands by aspect (width stays 100%)", () => {
    expect(mediaBandHeightStyle(undefined)).toBeUndefined();
    expect(mediaBandAspectRatio(5)).toBeCloseTo(16 / 9, 3);
    expect(mediaBandAspectRatio(1)).toBeGreaterThan(mediaBandAspectRatio(5));
    expect(mediaBandAspectRatio(10)).toBeLessThan(mediaBandAspectRatio(5));
    const short = mediaBandHeightStyle(1) as Record<string, string>;
    const tall = mediaBandHeightStyle(10) as Record<string, string>;
    expect(short["--site-media-band-aspect"]).toBe(
      `${mediaBandAspectRatio(1).toFixed(3)} / 1`,
    );
    expect(tall["--site-media-band-aspect"]).toBe(
      `${mediaBandAspectRatio(10).toFixed(3)} / 1`,
    );
  });
});
