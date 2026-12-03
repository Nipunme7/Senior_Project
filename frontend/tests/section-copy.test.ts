import { describe, expect, it } from "vitest";
import {
  bodyFromParagraphs,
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
