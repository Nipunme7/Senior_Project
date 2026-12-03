import { describe, expect, it } from "vitest";
import {
  normalizeTextColor,
  resolveTextColorCss,
  textColorLabel,
  textColorSwatch,
} from "@/lib/fonts/text-color";

describe("text-color", () => {
  it("defaults unknown values to auto", () => {
    expect(normalizeTextColor(undefined)).toBe("auto");
    expect(normalizeTextColor("nope")).toBe("auto");
  });

  it("keeps tokens and hex", () => {
    expect(normalizeTextColor("accent")).toBe("accent");
    expect(normalizeTextColor("#abC")).toBe("#ABC");
    expect(normalizeTextColor("#112233")).toBe("#112233");
  });

  it("resolves CSS for brand tokens and hex", () => {
    expect(resolveTextColorCss("auto")).toBeUndefined();
    expect(resolveTextColorCss("ink")).toBe("var(--site-secondary)");
    expect(resolveTextColorCss("accent")).toBe("var(--site-accent)");
    expect(resolveTextColorCss("#ff00aa")).toBe("#FF00AA");
  });

  it("labels and swatches brand picks", () => {
    const theme = {
      primary: "#111111",
      secondary: "#eeeeee",
      accent: "#c45c26",
    };
    expect(textColorLabel("accent")).toBe("Accent");
    expect(textColorSwatch("accent", theme)).toBe("#c45c26");
    expect(textColorSwatch("auto", theme, "white")).toBe("#ffffff");
  });
});
