import { describe, expect, it } from "vitest";
import {
  normalizeOwnerHref,
  parseInlineLinks,
  patchTextHrefs,
  wrapSelectionWithLink,
  wrapSelectionWithMark,
} from "@/lib/sites/text-hrefs";

describe("text hrefs", () => {
  it("normalizes http, hash, mailto, and bare domains", () => {
    expect(normalizeOwnerHref("https://book.example")).toBe(
      "https://book.example",
    );
    expect(normalizeOwnerHref("#contact_01")).toBe("#contact_01");
    expect(normalizeOwnerHref("mailto:hi@x.com")).toBe("mailto:hi@x.com");
    expect(normalizeOwnerHref("winery.com/tasting")).toBe(
      "https://winery.com/tasting",
    );
    expect(normalizeOwnerHref("  ")).toBe("");
  });

  it("drops empty keys so unlinked copy stays unlink", () => {
    expect(patchTextHrefs({ headline: "https://a.com" }, "headline", "")).toBe(
      undefined,
    );
    expect(
      patchTextHrefs({ headline: "https://a.com" }, "subheadline", "b.com"),
    ).toEqual({
      headline: "https://a.com",
      subheadline: "https://b.com",
    });
  });

  it("parses [label](url) without treating other text as HTML", () => {
    expect(
      parseInlineLinks("Visit the [Winery](https://winery.test) today"),
    ).toEqual([
      { text: "Visit the " },
      { text: "Winery", href: "https://winery.test" },
      { text: " today" },
    ]);
  });

  it("wraps a selected word in a markdown link", () => {
    expect(
      wrapSelectionWithLink("Visit the Winery", 10, 16, "winery.com"),
    ).toBe("Visit the [Winery](https://winery.com)");
  });

  it("does not wrap the whole paragraph when nothing is selected", () => {
    expect(wrapSelectionWithLink("Visit the Winery", 4, 4, "winery.com")).toBe(
      "Visit the Winery",
    );
  });

  it("parses italic and underline on a single word", () => {
    expect(
      parseInlineLinks("Visit the *Winery* for __tours__ today"),
    ).toEqual([
      { text: "Visit the " },
      { text: "Winery", italic: true },
      { text: " for " },
      { text: "tours", underline: true },
      { text: " today" },
    ]);
  });

  it("toggles italic on a selected word", () => {
    expect(wrapSelectionWithMark("Visit the Winery", 10, 16, "italic")).toBe(
      "Visit the *Winery*",
    );
    expect(wrapSelectionWithMark("Visit the *Winery*", 11, 17, "italic")).toBe(
      "Visit the Winery",
    );
  });
});
