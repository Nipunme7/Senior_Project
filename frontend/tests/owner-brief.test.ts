import { describe, expect, it } from "vitest";
import {
  ownerBriefFromFields,
  readOwnerBrief,
  withOwnerBrief,
} from "@/lib/owner/owner-brief";
import type { WebsiteConfig } from "@/lib/types/website-config";

const baseConfig = {
  siteName: "Harbor Pine",
  theme: {
    style: "luxury" as const,
    primaryColor: "#111111",
    secondaryColor: "#f4efe7",
    accentColor: "#c4a579",
  },
  sections: [
    {
      id: "hero_01",
      type: "hero" as const,
      variant: "centered" as const,
      props: { headline: "Harbor Pine" },
    },
  ],
} satisfies WebsiteConfig;

describe("owner brief", () => {
  it("keeps wizard facts on the config instead of generated copy", () => {
    const brief = ownerBriefFromFields({
      businessType: "Winery",
      description: "Tasting room on the lake",
      servicesText: "Tastings\nTours",
      phone: "555-0100",
      address: "",
      referenceStoragePath: "site-id/reference/website.jpg",
      referenceRationale: "Matched cafe-hospitality.",
    });
    expect(brief).toEqual({
      businessType: "Winery",
      description: "Tasting room on the lake",
      servicesText: "Tastings\nTours",
      phone: "555-0100",
      referenceStoragePath: "site-id/reference/website.jpg",
      referenceRationale: "Matched cafe-hospitality.",
    });

    const saved = withOwnerBrief(baseConfig, brief);
    expect(readOwnerBrief(saved)).toEqual(brief);
  });

  it("falls back to contact facts when no brief was stored", () => {
    const config: WebsiteConfig = {
      ...baseConfig,
      sections: [
        ...baseConfig.sections,
        {
          id: "contact_01",
          type: "contact",
          variant: "simple",
          props: {
            address: "1 Pine Rd",
            phone: "555-0100",
            email: "hi@example.com",
            hours: "Sat 12–5",
            social: { instagram: "https://instagram.com/harbor" },
          },
        },
      ],
    };
    expect(readOwnerBrief(config)).toMatchObject({
      address: "1 Pine Rd",
      phone: "555-0100",
      email: "hi@example.com",
      hours: "Sat 12–5",
      instagram: "https://instagram.com/harbor",
    });
  });
});
