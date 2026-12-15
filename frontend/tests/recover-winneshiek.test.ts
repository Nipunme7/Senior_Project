import { describe, expect, it } from "vitest";
import {
  WINNESHIEK_RECOVERY_CONFIG,
  WINNESHIEK_SITE_ID,
  maybeRecoverPrunedWinery,
} from "@/lib/owner/recover-winneshiek";
import type { WebsiteConfig } from "@/lib/types/website-config";

const pruned: WebsiteConfig = {
  siteName: "Winneshiek Wildberry Winery",
  theme: {
    style: "luxury",
    primaryColor: "#171615",
    secondaryColor: "#f4efe7",
    accentColor: "#c4a579",
  },
  ownerBrief: { templateId: "beauty-care", inspirationId: "luxury" },
  sections: [
    {
      id: "navbar_01",
      type: "navbar",
      variant: "transparent-overlay",
      props: { brandName: "Winery" },
    },
    {
      id: "hero_01",
      type: "hero",
      variant: "fullscreen-image",
      props: { headline: "Winery" },
    },
  ],
};

describe("maybeRecoverPrunedWinery", () => {
  it("restores wines/story/visit when only navbar and hero remain", () => {
    const next = maybeRecoverPrunedWinery(WINNESHIEK_SITE_ID, pruned);
    expect(next?.sections.map((section) => section.id)).toEqual(
      WINNESHIEK_RECOVERY_CONFIG.sections.map((section) => section.id),
    );
    expect(next?.ownerBrief).toEqual(pruned.ownerBrief);
  });

  it("does not overwrite a site that still has page sections", () => {
    const full: WebsiteConfig = {
      ...pruned,
      sections: [
        ...pruned.sections,
        {
          id: "about_01",
          type: "about",
          variant: "image-right",
          props: { heading: "Keep me", body: "Story" },
        },
      ],
    };
    expect(maybeRecoverPrunedWinery(WINNESHIEK_SITE_ID, full)).toBeNull();
  });

  it("ignores other sites", () => {
    expect(maybeRecoverPrunedWinery("other-id", pruned)).toBeNull();
  });
});
