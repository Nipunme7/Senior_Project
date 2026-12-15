import type {
  ContactProps,
  FooterProps,
  SocialLinks,
  WebsiteConfig,
} from "@/lib/types/website-config";

const SOCIAL_KEYS: (keyof SocialLinks)[] = [
  "instagram",
  "facebook",
  "twitter",
  "linkedin",
  "tiktok",
  "youtube",
];

function mergeSocial(
  primary: SocialLinks | undefined,
  fallback: SocialLinks | undefined,
): SocialLinks | undefined {
  const next: SocialLinks = {};
  let any = false;
  for (const key of SOCIAL_KEYS) {
    const value = text(primary?.[key]) || text(fallback?.[key]);
    if (value) {
      next[key] = value;
      any = true;
    }
  }
  return any ? next : undefined;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Ready-made footer fills empty slots from Visit/contact
 * so location, phone, hours, and social show without retyping.
 */
export function enrichFooterFromSite(config: WebsiteConfig): WebsiteConfig {
  const footerIndex = config.sections.findIndex(
    (section) => section.type === "footer",
  );
  if (footerIndex < 0) return config;

  const footer = config.sections[footerIndex];
  if (footer.type !== "footer") return config;

  const contact = config.sections.find((section) => section.type === "contact");
  const fromContact = (contact?.props ?? {}) as ContactProps;
  const props = footer.props;

  const next: FooterProps = {
    ...props,
    address: text(props.address) || text(fromContact.address) || undefined,
    phone: text(props.phone) || text(fromContact.phone) || undefined,
    email: text(props.email) || text(fromContact.email) || undefined,
    hours: text(props.hours) || text(fromContact.hours) || undefined,
    social: mergeSocial(props.social, fromContact.social),
  };

  const sections = config.sections.slice();
  sections[footerIndex] = { ...footer, props: next };
  return { ...config, sections };
}
