import type {
  AboutProps,
  ContactProps,
  FooterProps,
  OwnerBrief,
  ServicesProps,
  WebsiteConfig,
} from "@/lib/types/website-config";

function compactBrief(brief: OwnerBrief): OwnerBrief {
  const next: OwnerBrief = {};
  (Object.keys(brief) as (keyof OwnerBrief)[]).forEach((key) => {
    const value = brief[key]?.trim();
    if (value) {
      next[key] = value;
    }
  });
  return next;
}

export function ownerBriefFromFields(input: OwnerBrief): OwnerBrief {
  return compactBrief(input);
}

export function withOwnerBrief(
  config: WebsiteConfig,
  brief: OwnerBrief,
): WebsiteConfig {
  const ownerBrief = compactBrief(brief);
  if (Object.keys(ownerBrief).length === 0) {
    return { ...config, ownerBrief: config.ownerBrief };
  }
  return { ...config, ownerBrief };
}

function socialValue(
  social: ContactProps["social"] | FooterProps["social"],
  key: keyof NonNullable<ContactProps["social"]>,
): string | undefined {
  const value = social?.[key];
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** Prefer saved wizard facts. Older sites fall back to contact/footer/services. */
export function readOwnerBrief(
  config: WebsiteConfig | null | undefined,
): OwnerBrief {
  const saved = config?.ownerBrief;
  if (saved && typeof saved === "object") {
    return compactBrief(saved);
  }
  if (!config) {
    return {};
  }
  const contact = config.sections.find((section) => section.type === "contact");
  const footer = config.sections.find((section) => section.type === "footer");
  const services = config.sections.find((section) => section.type === "services");
  const about = config.sections.find((section) => section.type === "about");
  const contactProps = (contact?.props ?? {}) as ContactProps;
  const footerProps = (footer?.props ?? {}) as FooterProps;
  const aboutProps = (about?.props ?? {}) as AboutProps;
  const serviceItems = ((services?.props ?? {}) as ServicesProps).items ?? [];
  const social = contactProps.social ?? footerProps.social;
  return compactBrief({
    description: aboutProps.body,
    servicesText: serviceItems
      .map((item) => item.name)
      .filter(Boolean)
      .join("\n"),
    address: contactProps.address ?? footerProps.address,
    phone: contactProps.phone ?? footerProps.phone,
    email: contactProps.email ?? footerProps.email,
    hours: contactProps.hours ?? footerProps.hours,
    instagram: socialValue(social, "instagram"),
    facebook: socialValue(social, "facebook"),
    twitter: socialValue(social, "twitter"),
    linkedin: socialValue(social, "linkedin"),
    tiktok: socialValue(social, "tiktok"),
    youtube: socialValue(social, "youtube"),
  });
}
