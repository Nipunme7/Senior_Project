import type { WebsiteConfig } from "@/lib/types/website-config";

/** Published Winneshiek row that the studio starter prune emptied. */
export const WINNESHIEK_SITE_ID = "6aa69236-5d75-4f41-a924-4d1de7bd4665";

/**
 * Last full config captured before studio wiped page sections.
 * Used only to restore this site when the saved draft is navbar/hero(/footer) only.
 */
export const WINNESHIEK_RECOVERY_CONFIG: WebsiteConfig = {
  siteName: "Winneshiek Wildberry Winery",
  theme: {
    style: "luxury",
    templateId: "beauty-care",
    primaryColor: "#f5efeb",
    secondaryColor: "#241815",
    accentColor: "#5a1e27",
    templateVersion: 3,
    visualQaPassed: false,
  },
  sections: [
    {
      id: "navbar_01",
      type: "navbar",
      variant: "transparent-overlay",
      mobileProps: { linkGap: 5, barHeight: 5, brandSize: 5 },
      props: {
        ctaLabel: "Visit",
        ctaHref: "#about_02",
        brandName: "Winneshiek Wildberry Winery",
        links: [
          { href: "#hero_01", label: "Home" },
          { href: "#services_01", label: "Wines" },
          { href: "#about_01", label: "Our Story" },
        ],
      },
    },
    {
      id: "hero_01",
      type: "hero",
      variant: "fullscreen-image",
      mediaIds: ["03463be2-0b9e-4913-a6ee-186d5103ae0f"],
      mobileMediaIds: ["1714f532-ac1c-4f7f-be0b-74354076cc96"],
      mobileProps: {
        textAlign: "center",
        headingSize: 11,
        textOffsetX: 54,
        textOffsetY: 34,
        sectionHeight: 10,
        subheadingSize: 8,
      },
      props: {
        headline: "Winneshiek Wildberry Winery",
        subheadline: "Local service you can trust.",
        ctaLabel: "Contact us",
        ctaHref: "#hero_01",
        headingSize: 8,
        subheadingSize: 8,
        headingFont: "source-sans",
        textOffsetX: 36,
        textOffsetY: 39,
        imageFit: "contain",
        mediaVeil: "light",
        sectionHeight: 5,
        textAlign: "center",
      },
    },
    {
      id: "services_01",
      type: "about",
      variant: "fullscreen-image",
      title: "Wines",
      mediaIds: ["d3786af9-1d58-4ee0-80b0-3bdef710506f"],
      mobileMediaIds: ["9b9d49a6-d103-4ef1-912c-acbf0de3be1f"],
      mobileProps: {
        headingSize: 8,
        textOffsetY: 49,
        headingColor: "auto",
        imagePosition: "center",
        sectionHeight: 10,
        subheadingSize: 4,
        subheadingColor: "auto",
      },
      props: {
        heading: "OUR WINES",
        subheading: "CURATED SELECTIONS OF HANDCRAFTED WINES",
        body: "",
        headingSize: 11,
        subheadingSize: 12,
        headingFont: "cormorant",
        textAlign: "center",
        headingAlign: "center",
        subheadingAlign: "center",
        textOffsetX: 50,
        textOffsetY: 28,
        imageFit: "contain",
        imagePosition: "center",
        mediaVeil: "light",
      },
    },
    {
      id: "about_01",
      type: "about",
      variant: "image-right",
      title: "Our Story",
      mediaIds: ["c84f18f2-6949-4fd1-b68d-2e9e1b23febb"],
      mobileProps: { imageOffsetX: 50 },
      props: {
        titleText: "OUR STORY",
        heading: "A Family Winery Rooted in History",
        body: "Winneshiek Wildberry Winery in Decorah is family owned and operated by Ken and Yvonne Barnes and their two daughters, Darla Jones and Beth Guzman. The farm has been in Yvonne's family for over 160 years.",
        paragraphs: [
          "Winneshiek Wildberry Winery in Decorah is family owned and operated by Ken and Yvonne Barnes and their two daughters, Darla Jones and Beth Guzman. The farm has been in Yvonne's family for over 160 years.",
          "Ken planted the first grapes in 2001, and in 2005 we opened our doors in a rebuilt dairy barn — now our winery, tasting room, and gift shop. Today, we farm 22 acres of vineyards and 2 acres of rhubarb, welcoming guests to enjoy wine, lunch, and the beauty of the countryside.",
          "Welcome to Winneshiek Wildberry Winery.",
        ],
        subheadingSize: 3,
        textOffsetX: 51,
        textOffsetY: 48,
        mediaVeil: "light",
      },
    },
    {
      id: "about_02",
      type: "about",
      variant: "fullscreen-image",
      title: "Visit",
      mediaIds: ["d96540d4-a89a-42cb-bcaf-367e6f038e9b"],
      mobileMediaIds: ["c84f18f2-6949-4fd1-b68d-2e9e1b23febb"],
      mobileProps: {
        titleSize: 1,
        headingSize: 5,
        textOffsetX: 72,
        textOffsetY: 46,
        headingAlign: "left",
        sectionHeight: 6,
        subheadingSize: 6,
        subheadingAlign: "left",
      },
      props: {
        heading: "Visit the Winery",
        body: "",
        headingSize: 9,
        subheadingSize: 6,
        headingAlign: "left",
        textOffsetX: 86,
        textOffsetY: 25,
        imagePosition: "center",
        sectionHeight: 1,
        contentBlocks: [
          {
            kind: "paragraph",
            text: "Enjoy a tasting, grab a bite to eat, explore our gift shop, and take in the views of our vineyard.",
          },
          {
            kind: "paragraph",
            text: "Welcome to Winneshiek Wildberry Winery.",
          },
          {
            kind: "button",
            text: "Visit Us",
            href: "#footer_01",
            style: "solid",
          },
        ],
      },
    },
    {
      id: "footer_01",
      type: "footer",
      variant: "mega-columns",
      title: "Footer",
      mobileProps: { brandOffsetX: 16, sectionHeight: 1 },
      props: {
        brandName: "Winneshiek Wildberry Winery",
        tagline: "",
        address: "12378 st, Decorah",
        phone: "+1 (563) 644 642",
        email: "WineryWW@gmail.com",
        hours: "9am - 5pm (Mon-Fri)",
        social: { instagram: "@WINERYWW" },
        textOffsetY: 44,
        sectionHeight: 3,
      },
    },
  ],
};

function pageSectionTypes(config: WebsiteConfig): string[] {
  return config.sections
    .map((section) => section.type)
    .filter(
      (type) => type !== "navbar" && type !== "hero" && type !== "footer",
    );
}

function visitCopyIsThin(config: WebsiteConfig): boolean {
  const visit = config.sections.find((section) => section.id === "about_02");
  if (!visit || visit.type !== "about") return true;
  const blocks = visit.props.contentBlocks ?? [];
  const story = config.sections.find((section) => section.id === "about_01");
  const storyBody =
    story && story.type === "about" ? String(story.props.body ?? "") : "";
  const wines = config.sections.find((section) => section.id === "services_01");
  const winesSub =
    wines && wines.type === "about" ? String(wines.props.subheading ?? "") : "";
  return (
    blocks.length < 2 ||
    storyBody.length < 80 ||
    !/CURATED SELECTIONS/i.test(winesSub)
  );
}

/** Restore the winery when chrome-only, or when inner copy/heights were stripped. */
export function maybeRecoverPrunedWinery(
  siteId: string,
  current: WebsiteConfig | null,
): WebsiteConfig | null {
  if (siteId !== WINNESHIEK_SITE_ID || !current) return null;
  if (pageSectionTypes(current).length > 0 && !visitCopyIsThin(current)) {
    return null;
  }
  return {
    ...WINNESHIEK_RECOVERY_CONFIG,
    ownerBrief: current.ownerBrief ?? WINNESHIEK_RECOVERY_CONFIG.ownerBrief,
  };
}
