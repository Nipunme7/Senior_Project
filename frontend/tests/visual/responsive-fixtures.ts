import type { MediaAsset, WebsiteConfig } from "../../lib/types/website-config";

function svgDataUrl(width: number, height: number, bg: string, fg: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${bg}"/><rect x="24" y="24" width="${width - 48}" height="${height - 48}" fill="none" stroke="${fg}" stroke-width="4" opacity="0.35"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="sans-serif" font-size="36">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Deterministic offline images spanning wide, ultrawide, square, and portrait aspect ratios. */
export const RESPONSIVE_TEST_MEDIA: Record<string, MediaAsset> = {
  wide_16_9: {
    id: "wide_16_9",
    type: "image",
    url: svgDataUrl(1600, 900, "#243025", "#f5efeb", "16:9 Landscape"),
    alt: "Landscape vineyard view",
  },
  ultrawide_21_9: {
    id: "ultrawide_21_9",
    type: "image",
    url: svgDataUrl(2100, 900, "#1c1917", "#e7e5e4", "21:9 Panoramic"),
    alt: "Panoramic studio interior",
  },
  square_1_1: {
    id: "square_1_1",
    type: "image",
    url: svgDataUrl(900, 900, "#44403c", "#faf8f4", "1:1 Square"),
    alt: "Square product shot",
  },
  portrait_3_4: {
    id: "portrait_3_4",
    type: "image",
    url: svgDataUrl(900, 1200, "#312e81", "#eef2ff", "3:4 Portrait"),
    alt: "Portrait craft photo",
  },
  mobile_portrait: {
    id: "mobile_portrait",
    type: "image",
    url: svgDataUrl(780, 1040, "#3f1d27", "#f5efeb", "Mobile 3:4"),
    alt: "Mobile portrait hero",
  },
};

export interface ResponsiveFixture {
  id: string;
  description: string;
  /** Expect dual centered hero CTAs to sit side-by-side at >= 390px. */
  expectCenteredDualHeroCtas?: boolean;
  config: WebsiteConfig;
}

export const RESPONSIVE_FIXTURES: readonly ResponsiveFixture[] = [
  {
    id: "winery-long-brand",
    description:
      "Overlay nav, long business name, fullscreen hero with dual CTAs, fullscreen about & empty-items services photo band",
    expectCenteredDualHeroCtas: true,
    config: {
      siteName: "Winneshiek Wildberry Winery",
      theme: {
        style: "luxury",
        templateId: "beauty-care",
        primaryColor: "#F5EFEB",
        secondaryColor: "#2C1810",
        accentColor: "#5A1E27",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "transparent-overlay",
          props: {
            brandName: "Winneshiek Wildberry Winery",
            links: [
              { label: "Home", href: "#hero_01" },
              { label: "Our Wines", href: "#about_01" },
              { label: "Tasting Room", href: "#services_01" },
            ],
            ctaLabel: "Visit",
            ctaHref: "#contact_01",
            brandSize: 5,
            linkSize: 4,
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "fullscreen-image",
          mediaIds: ["wide_16_9"],
          props: {
            headline: "Winneshiek Wildberry Winery",
            subheadline: "Local service you can trust.",
            ctaLabel: "Contact us",
            ctaHref: "#contact_01",
            secondaryCtaLabel: "Learn More",
            secondaryCtaHref: "#about_01",
            headingSize: 8,
            subheadingSize: 4,
            imageFit: "contain",
          },
        },
        {
          id: "about_01",
          type: "about",
          variant: "fullscreen-image",
          mediaIds: ["ultrawide_21_9"],
          props: {
            heading: "OUR WINES",
            subheading: "A CURATED SELECTION OF HANDCRAFTED ESTATE WINES",
            body: "Small-batch fruit and grape wines crafted in Decorah.",
            pullQuote: "Hand-harvested every autumn from our hilltop vines.",
            headingSize: 10,
            subheadingSize: 5,
            imageFit: "contain",
          },
        },
        {
          id: "services_01",
          type: "services",
          variant: "photo-cards",
          mediaIds: ["wide_16_9"],
          mobileMediaIds: ["mobile_portrait"],
          // Phone-only style layer: green everywhere, red on phone only.
          mobileProps: { headingColor: "#FF0000" },
          props: {
            headingColor: "#00FF00",
            heading: "TASTING FLIGHTS",
            subheading: "Seasonal pours on the patio every weekend.",
            items: [],
          },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "basic",
          props: {
            brandName: "Winneshiek Wildberry Winery",
            copyright: "© Winneshiek Wildberry Winery",
          },
        },
      ],
    },
  },
  {
    id: "catalog-all-sections-dark",
    description:
      "Dark luxury template with floating-pill nav, very long name/heading/buttons, mixed image aspect ratios, 3-tier pricing, featured gallery, image CTA, split contact, mega footer",
    config: {
      siteName: "Metropolitan Precision Detailing & Ceramic Studio",
      theme: {
        style: "luxury",
        templateId: "auto-detail",
        primaryColor: "#111214",
        secondaryColor: "#F4EFE7",
        accentColor: "#C4A579",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "floating-pill",
          props: {
            brandName: "Metropolitan Precision Detailing Studio",
            links: [
              { label: "Story", href: "#about_01" },
              { label: "Packages", href: "#services_01" },
              { label: "Pricing", href: "#pricing_01" },
              { label: "Gallery", href: "#gallery_01" },
            ],
            ctaLabel: "Book Detail",
            ctaHref: "#contact_01",
            brandSize: 7,
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "fullscreen-image",
          mediaIds: ["wide_16_9"],
          props: {
            eyebrow: "Concours-grade paint correction",
            headline: "Showroom Finish Built to Outlast Every Season",
            subheadline:
              "Multi-stage paint correction, ceramic protection, and interior restoration tailored for daily drivers and weekend classics.",
            ctaLabel: "Schedule Consultation",
            ctaHref: "#contact_01",
            secondaryCtaLabel: "Explore Packages",
            secondaryCtaHref: "#services_01",
            headingSize: 12,
          },
        },
        {
          id: "about_01",
          type: "about",
          variant: "image-right",
          mediaIds: ["portrait_3_4"],
          props: {
            heading: "Obsessive Craftsmanship Without Shortcuts",
            body: "Every vehicle receives a full paint-depth inspection before a single pad touches the clear coat.",
          },
        },
        {
          id: "services_01",
          type: "services",
          variant: "photo-cards",
          mediaIds: ["wide_16_9", "square_1_1", "portrait_3_4"],
          props: {
            heading: "Signature Treatments",
            items: [
              {
                name: "Two-Stage Paint Correction",
                description: "Eliminates swirls, haze, and oxidation for mirror clarity.",
                price: "$650",
              },
              {
                name: "5-Year Ceramic Coating",
                description: "Hydrophobic protection with deep gloss.",
                price: "$950",
              },
              {
                name: "Full Interior Restoration",
                description: "Steam sanitization, leather conditioning, and trim seal.",
                price: "$320",
              },
            ],
          },
        },
        {
          id: "pricing_01",
          type: "pricing",
          variant: "cards",
          props: {
            heading: "Care Plans",
            items: [
              {
                name: "Essential Wash",
                price: "$120",
                description: "Single maintenance visit",
                features: ["Two-bucket hand wash", "Wheel barrel deep clean", "SiO2 topper"],
              },
              {
                name: "Collector Detail",
                price: "$480",
                description: "Full seasonal reset",
                features: ["One-step polish", "Interior leather care", "Engine bay dress"],
              },
              {
                name: "Concours Shield",
                price: "$1,250",
                description: "Complete ceramic package",
                features: ["Multi-stage correction", "5-year coating", "Annual inspection"],
              },
            ],
          },
        },
        {
          id: "gallery_01",
          type: "gallery",
          variant: "featured",
          mediaIds: ["ultrawide_21_9", "square_1_1", "portrait_3_4", "wide_16_9"],
          props: { heading: "Recent Bay Work", imageFit: "cover" },
        },
        {
          id: "testimonials_01",
          type: "testimonials",
          variant: "featured-quote",
          props: {
            heading: "Driver Reviews",
            items: [
              {
                quote: "My ten-year-old coupe came out looking deeper than the day it left the factory.",
                name: "Marcus Lindholm",
                role: "Porsche Club Member",
              },
            ],
          },
        },
        {
          id: "cta_01",
          type: "cta",
          variant: "image-background",
          mediaIds: ["square_1_1"],
          props: {
            heading: "Ready for Glass-Like Paint?",
            subheading: "Reserve a bay slot this week.",
            ctaLabel: "Reserve Your Spot",
            ctaHref: "#contact_01",
          },
        },
        {
          id: "contact_01",
          type: "contact",
          variant: "split",
          mediaIds: ["wide_16_9"],
          props: {
            heading: "Visit the Shop",
            address: "840 Industrial Parkway, Suite B\nMinneapolis, MN 55413",
            phone: "612-555-0199",
            email: "appointments@metropolitanprecisiondetailing.example",
            hours: "Mon–Sat, 8am–6pm",
            social: { instagram: "@metrodetail", youtube: "https://youtube.com/@metrodetail" },
          },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "mega-columns",
          props: {
            brandName: "Metropolitan Precision Detailing Studio",
            tagline: "Crafted paint protection in the Twin Cities.",
            links: [
              { label: "Story", href: "#about_01" },
              { label: "Treatments", href: "#services_01" },
              { label: "Care Plans", href: "#pricing_01" },
              { label: "Gallery", href: "#gallery_01" },
              { label: "Contact", href: "#contact_01" },
            ],
            copyright: "© 2026 Metropolitan Precision Detailing Studio",
          },
        },
      ],
    },
  },
  {
    id: "catalog-all-sections-light",
    description:
      "Light professional template: split-logo nav, split-left hero (left-aligned buttons), numbered-list services, simple-list pricing, masonry gallery, cards testimonials, banner CTA, contact form",
    config: {
      siteName: "Northstar Advisory Group",
      theme: {
        style: "professional",
        templateId: "professional-services",
        primaryColor: "#FAF8F4",
        secondaryColor: "#1E293B",
        accentColor: "#0F766E",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "split-logo",
          props: {
            brandName: "Northstar Advisory Group",
            links: [
              { label: "Practice", href: "#services_01" },
              { label: "Fees", href: "#pricing_01" },
              { label: "Contact", href: "#contact_01" },
            ],
            ctaLabel: "Consult",
            ctaHref: "#contact_01",
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "split-left",
          mediaIds: ["wide_16_9"],
          props: {
            headline: "Clear Financial Counsel for Growing Businesses",
            subheadline: "Practical tax strategy, fractional CFO support, and audit readiness.",
            ctaLabel: "Book a Call",
            ctaHref: "#contact_01",
            secondaryCtaLabel: "Our Practice",
            secondaryCtaHref: "#services_01",
          },
        },
        {
          id: "services_01",
          type: "services",
          variant: "numbered-list",
          props: {
            heading: "Advisory Pillars",
            items: [
              { name: "Tax Planning & Structuring", description: "Year-round guidance with zero April surprises." },
              { name: "Fractional CFO", description: "Monthly cash-flow modeling and board reporting." },
              { name: "M&A Readiness", description: "Clean financials ahead of investment or exit." },
            ],
          },
        },
        {
          id: "pricing_01",
          type: "pricing",
          variant: "simple-list",
          props: {
            heading: "Engagement Retainers",
            items: [
              { name: "Quarterly Tax Review", price: "$750/qtr", description: "Entity & estimate optimization" },
              { name: "Monthly Advisory Retainer", price: "$2,400/mo", description: "Full close + CFO check-in" },
            ],
          },
        },
        {
          id: "gallery_01",
          type: "gallery",
          variant: "masonry",
          mediaIds: ["portrait_3_4", "wide_16_9", "square_1_1"],
          props: { heading: "Our Offices", imageFit: "cover" },
        },
        {
          id: "testimonials_01",
          type: "testimonials",
          variant: "cards",
          props: {
            heading: "Client Notes",
            items: [
              { quote: "Saved us six figures in our first year restructuring.", name: "Elena Ortiz", role: "Founder" },
              { quote: "Responsive, plain-spoken, and rock solid.", name: "David Park", role: "COO" },
              { quote: "Our board decks finally make sense in five minutes.", name: "Hannah Brooks", role: "CEO" },
            ],
          },
        },
        {
          id: "cta_01",
          type: "cta",
          variant: "banner",
          props: {
            heading: "Start With a 20-Minute Review",
            subheading: "No obligation, just clear answers.",
            ctaLabel: "Request Review",
            ctaHref: "#contact_01",
          },
        },
        {
          id: "contact_01",
          type: "contact",
          variant: "simple",
          props: {
            heading: "Get in Touch",
            address: "200 Main St, Suite 400\nDes Moines, IA 50309",
            phone: "515-555-0144",
            email: "hello@northstaradvisory.example",
          },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "basic",
          props: {
            brandName: "Northstar Advisory Group",
            links: [
              { label: "Practice", href: "#services_01" },
              { label: "Fees", href: "#pricing_01" },
              { label: "Contact", href: "#contact_01" },
            ],
            copyright: "© 2026 Northstar Advisory Group",
          },
        },
      ],
    },
  },
  {
    id: "catalog-minimal-missing-content",
    description:
      "Essential template with missing media, missing subheadings, missing email, extreme heading scale (22), and manifesto principles",
    config: {
      siteName: "Quiet Type Studio",
      theme: {
        style: "minimal",
        templateId: "essential",
        primaryColor: "#FFFFFF",
        secondaryColor: "#0F172A",
        accentColor: "#334155",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "minimal-center",
          props: {
            brandName: "Quiet Type Studio",
            links: [{ label: "Manifesto", href: "#about_01" }],
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "typographic-only",
          props: {
            headline: "Thoughtful Editorial Design",
            ctaLabel: "Start a New Project Together Today",
            ctaHref: "#contact_01",
            secondaryCtaLabel: "",
            headingSize: 22,
          },
        },
        {
          id: "about_01",
          type: "about",
          variant: "manifesto",
          props: {
            heading: "How We Work",
            body: "No fluff, no filler.",
            principles: [
              "Typography carries hierarchy before decoration.",
              "Every viewport deserves deliberate proportions.",
            ],
          },
        },
        {
          id: "services_01",
          type: "services",
          variant: "icon-grid",
          props: {
            heading: "Capabilities",
            items: [{ name: "Brand Systems" }, { name: "Editorial Web" }, { name: "Art Direction" }],
          },
        },
        {
          id: "cta_01",
          type: "cta",
          variant: "simple",
          props: {
            heading: "Let's Talk",
            ctaLabel: "Email Us",
            ctaHref: "#contact_01",
          },
        },
        {
          id: "contact_01",
          type: "contact",
          variant: "simple",
          props: {
            heading: "Studio",
            address: "Portland, OR",
          },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "minimal-inline",
          props: {
            brandName: "Quiet Type Studio",
            copyright: "© Quiet Type Studio",
          },
        },
      ],
    },
  },
  {
    id: "catalog-editorial-and-gallery",
    description:
      "Warm editorial template with right-aligned brand, left-aligned editorial hero with ghost+solid buttons, founder-portrait about, list services, 4-photo grid gallery, right-aligned CTA",
    config: {
      siteName: "Atelier Solis Botanical Salon",
      theme: {
        style: "luxury",
        templateId: "beauty-care",
        primaryColor: "#1C1917",
        secondaryColor: "#FAF5F0",
        accentColor: "#D4A5A5",
      },
      sections: [
        {
          id: "navbar_01",
          type: "navbar",
          variant: "transparent-overlay",
          props: {
            brandName: "Atelier Solis Botanical Salon",
            brandSide: "right",
            linksAlign: "left",
            links: [
              { label: "Founder", href: "#about_01" },
              { label: "Menu", href: "#services_01" },
              { label: "Lookbook", href: "#gallery_01" },
            ],
            ctaLabel: "Reserve",
            ctaHref: "#cta_01",
          },
        },
        {
          id: "hero_01",
          type: "hero",
          variant: "editorial-offset",
          props: {
            eyebrow: "Botanical Hair & Skin",
            headline: "Unhurried Craft in Natural Light",
            subheadline: "Organic formulations, precision cutting, and quiet appointments.",
            ctaLabel: "Book Visit",
            ctaHref: "#cta_01",
            ctaStyle: "solid",
            secondaryCtaLabel: "View Menu",
            secondaryCtaHref: "#services_01",
            secondaryCtaStyle: "ghost",
            headingSize: 16,
          },
        },
        {
          id: "about_01",
          type: "about",
          variant: "founder-portrait",
          mediaIds: ["portrait_3_4"],
          props: {
            heading: "Meet the Founder",
            body: "Twelve years behind the chair led us to open a calmer, single-chair botanical studio.",
          },
        },
        {
          id: "services_01",
          type: "services",
          variant: "list",
          props: {
            heading: "Service Menu",
            items: [
              { name: "Architectural Cut", description: "Dry & wet shaping with botanical wash.", price: "$95" },
              { name: "Gloss & Tone", description: "Ammonia-free luminous glaze.", price: "$110" },
            ],
          },
        },
        {
          id: "gallery_01",
          type: "gallery",
          variant: "grid",
          mediaIds: ["square_1_1", "portrait_3_4", "wide_16_9", "ultrawide_21_9"],
          props: { heading: "Studio Lookbook", imageFit: "cover" },
        },
        {
          id: "cta_01",
          type: "cta",
          variant: "simple",
          props: {
            heading: "Quiet Hours Available This Week",
            subheading: "Reserve directly online.",
            textAlign: "right",
            ctaLabel: "Book Now",
            ctaHref: "#footer_01",
          },
        },
        {
          id: "footer_01",
          type: "footer",
          variant: "editorial-wordmark",
          props: {
            brandName: "Atelier Solis Botanical Salon",
            links: [
              { label: "Founder", href: "#about_01" },
              { label: "Menu", href: "#services_01" },
            ],
            copyright: "© 2026 Atelier Solis Botanical Salon",
          },
        },
      ],
    },
  },
];
