import { describe, expect, it } from "vitest";
import {
  socialHandleLabel,
  socialProfileHref,
} from "@/components/site-sections/SocialLinksList";

describe("socialProfileHref", () => {
  it("turns a bare Instagram handle into a profile URL", () => {
    expect(socialProfileHref("instagram", "nlfhsdfhsdof")).toBe(
      "https://www.instagram.com/nlfhsdfhsdof",
    );
    expect(socialProfileHref("instagram", "@winery")).toBe(
      "https://www.instagram.com/winery",
    );
  });

  it("keeps a full URL", () => {
    expect(
      socialProfileHref("facebook", "https://facebook.com/winery"),
    ).toBe("https://facebook.com/winery");
  });

  it("maps other networks", () => {
    expect(socialProfileHref("twitter", "winery")).toBe("https://x.com/winery");
    expect(socialProfileHref("tiktok", "@winery")).toBe(
      "https://www.tiktok.com/@winery",
    );
  });

  it("shows an @handle on the footer link", () => {
    expect(
      socialHandleLabel("rewrd", "https://www.instagram.com/rewrd"),
    ).toBe("@rewrd");
  });
});
