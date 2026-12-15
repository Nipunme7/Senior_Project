import { describe, expect, it } from "vitest";
import {
  IMAGE_SIZE_SCALE_MAX,
  normalizeImageFit,
  normalizeImageSize,
  splitImageFrameStyle,
  splitImageGridVars,
  splitImageOffsetStyle,
  withShowFullPhotos,
} from "@/lib/media/image-fit";

describe("normalizeImageFit", () => {
  it("defaults to contain so full photos show without crop", () => {
    expect(normalizeImageFit(undefined)).toBe("contain");
    expect(normalizeImageFit("nope")).toBe("contain");
  });

  it("keeps explicit cover or contain", () => {
    expect(normalizeImageFit("cover")).toBe("cover");
    expect(normalizeImageFit("contain")).toBe("contain");
  });
});

describe("withShowFullPhotos", () => {
  it("rewrites legacy cover on media sections to contain", () => {
    const config = {
      sections: [
        { id: "hero_01", type: "hero", props: { imageFit: "cover" } },
        { id: "about_01", type: "about", props: { imageFit: "cover" } },
        { id: "footer_01", type: "footer", props: {} },
      ],
    };
    const next = withShowFullPhotos(config);
    expect(next.sections[0]?.props).toEqual({ imageFit: "contain" });
    expect(next.sections[1]?.props).toEqual({ imageFit: "contain" });
    expect(next.sections[2]).toBe(config.sections[2]);
  });

  it("returns the same config when nothing changes", () => {
    const config = {
      sections: [
        { id: "hero_01", type: "hero", props: { imageFit: "contain" } },
      ],
    };
    expect(withShowFullPhotos(config)).toBe(config);
  });
});

describe("split image size", () => {
  it("clamps photo size to 1–30", () => {
    expect(IMAGE_SIZE_SCALE_MAX).toBe(30);
    expect(normalizeImageSize(undefined)).toBe(5);
    expect(normalizeImageSize(1)).toBe(1);
    expect(normalizeImageSize(10)).toBe(10);
    expect(normalizeImageSize(30)).toBe(30);
    expect(normalizeImageSize(99)).toBe(30);
    expect(normalizeImageSize(0)).toBe(1);
  });

  it("grows the photo width and column as the slider goes up", () => {
    const small = splitImageFrameStyle(1);
    const mid = splitImageFrameStyle(10);
    const large = splitImageFrameStyle(30);
    expect(Number.parseFloat(String(mid.width))).toBeGreaterThan(
      Number.parseFloat(String(small.width)),
    );
    expect(Number.parseFloat(String(large.width))).toBeGreaterThan(
      Number.parseFloat(String(mid.width)),
    );
    expect(large.maxWidth).toBe("none");
    expect(small.height).toBe("auto");
    expect(large.height).toBe("auto");
    const smallGrid = splitImageGridVars(1, false);
    const largeGrid = splitImageGridVars(30, false);
    expect(Number.parseFloat(largeGrid["--site-split-b"] ?? "0")).toBeGreaterThan(
      Number.parseFloat(smallGrid["--site-split-b"] ?? "0"),
    );
  });

  it("places the photo with the same 0–100 left/up sliders as copy", () => {
    const center = splitImageOffsetStyle(50, 50);
    const left = splitImageOffsetStyle(0, 50);
    const right = splitImageOffsetStyle(100, 50);
    const up = splitImageOffsetStyle(50, 0);
    const down = splitImageOffsetStyle(50, 100);
    expect(center.left).toBe("0%");
    expect(center.transform).toBe("translateX(0%)");
    expect(left.left).toBe("-100%");
    expect(left.transform).toBe("translateX(100%)");
    expect(right.left).toBe("100%");
    expect(right.transform).toBe("translateX(-100%)");
    expect(Number.parseFloat(String(up.marginTop))).toBeLessThan(0);
    expect(Number.parseFloat(String(down.marginTop))).toBeGreaterThan(0);
  });
});
