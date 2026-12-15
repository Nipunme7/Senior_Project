import { describe, expect, it } from "vitest";
import { siteReferenceStoragePath } from "@/lib/media/site-reference";

describe("site reference storage", () => {
  it("keeps the screenshot under the site folder, not the media catalog", () => {
    expect(siteReferenceStoragePath("adc3ef2d-site")).toBe(
      "adc3ef2d-site/reference/website.jpg",
    );
  });
});
