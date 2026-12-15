import { describe, expect, it } from "vitest";
import { catalogButtonSizeStyle } from "@/lib/fonts/site-fonts";

describe("catalog button size", () => {
  it("uses the same rem padding and min-height at the default step", () => {
    const mid = catalogButtonSizeStyle(5);
    expect(mid.minHeight).toBe("2.75rem");
    expect(mid.padding).toBe("0.63rem 1.25rem");
  });

  it("grows type and chip together at a larger step", () => {
    const small = catalogButtonSizeStyle(2);
    const large = catalogButtonSizeStyle(12);
    expect(Number.parseFloat(String(small.minHeight))).toBeLessThan(
      Number.parseFloat(String(large.minHeight)),
    );
    expect(String(large.fontSize)).toMatch(/cqw/);
  });
});
