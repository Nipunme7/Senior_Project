import { describe, expect, it } from "vitest";
import {
  blocksWithoutIntroDuplicates,
  bodyFromParagraphs,
  contentBlocksFromProps,
  patchContentBlocks,
  paragraphsFromProps,
} from "@/lib/sites/section-copy";

describe("paragraphsFromProps", () => {
  it("prefers the paragraphs array", () => {
    expect(
      paragraphsFromProps({
        paragraphs: ["First.", "Second."],
        body: "Legacy blob",
        subheading: "Welcome",
      }),
    ).toEqual(["First.", "Second."]);
  });

  it("splits a body blob when it is not the same as the subheading", () => {
    expect(
      paragraphsFromProps({
        body: "One.\n\nTwo.",
        subheading: "Welcome",
      }),
    ).toEqual(["One.", "Two."]);
  });

  it("does not duplicate a subheading that was copied into body", () => {
    expect(
      paragraphsFromProps({
        body: "Welcome",
        subheading: "Welcome",
      }),
    ).toEqual([]);
  });
});

describe("bodyFromParagraphs", () => {
  it("joins trimmed paragraphs for the legacy body field", () => {
    expect(bodyFromParagraphs(["  A.  ", "", "B."])).toBe("A.\n\nB.");
  });
});

describe("contentBlocksFromProps", () => {
  it("prefers structured blocks over a paragraphs array", () => {
    expect(
      contentBlocksFromProps({
        contentBlocks: [
          { kind: "paragraph", text: "One." },
          { kind: "button", text: "Book", href: "#contact_01", style: "solid" },
        ],
        paragraphs: ["Ignored."],
      }),
    ).toEqual([
      { kind: "paragraph", text: "One." },
      { kind: "button", text: "Book", href: "#contact_01", style: "solid" },
    ]);
  });

  it("keeps spaces in button labels and paragraphs while editing", () => {
    expect(
      contentBlocksFromProps({
        contentBlocks: [
          { kind: "button", text: "Visit the ", href: "#contact_01" },
          { kind: "paragraph", text: "Hello " },
        ],
      }),
    ).toEqual([
      { kind: "button", text: "Visit the ", href: "#contact_01" },
      { kind: "paragraph", text: "Hello " },
    ]);
  });

  it("falls back to paragraphs when contentBlocks have no copy", () => {
    expect(
      contentBlocksFromProps({
        contentBlocks: [{ size: 12 }, { offsetX: 20 }],
        paragraphs: ["Keep this."],
      }),
    ).toEqual([{ kind: "paragraph", text: "Keep this." }]);
  });

  it("drops extra blocks that reprint the heading or title", () => {
    expect(
      blocksWithoutIntroDuplicates(
        [
          { kind: "paragraph", text: "Visit the Winery" },
          { kind: "paragraph", text: "Enjoy a tasting." },
          { kind: "button", text: "Visit the Winery", href: "#contact_01" },
        ],
        { heading: "Visit the Winery", titleText: "OUR STORY" },
      ),
    ).toEqual([
      { kind: "paragraph", text: "Enjoy a tasting." },
      { kind: "button", text: "Visit the Winery", href: "#contact_01" },
    ]);
  });

  it("migrates legacy paragraphs into paragraph blocks", () => {
    expect(
      contentBlocksFromProps({
        paragraphs: ["First.", "Second."],
      }),
    ).toEqual([
      { kind: "paragraph", text: "First." },
      { kind: "paragraph", text: "Second." },
    ]);
  });
});

describe("patchContentBlocks", () => {
  it("keeps legacy paragraphs in sync for older render paths", () => {
    expect(
      patchContentBlocks([
        { kind: "paragraph", text: "Hello." },
        { kind: "button", text: "Visit", href: "#contact_01" },
      ]),
    ).toEqual({
      contentBlocks: [
        { kind: "paragraph", text: "Hello." },
        { kind: "button", text: "Visit", href: "#contact_01" },
      ],
      paragraphs: ["Hello."],
      body: "Hello.",
    });
  });
});
