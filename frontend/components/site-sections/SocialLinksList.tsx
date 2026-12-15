import type { SocialLinks } from "@/lib/types/website-config";

const SOCIAL_ENTRIES: {
  key: keyof SocialLinks;
  label: string;
  host: string;
  prefix: string;
  placeholder: string;
}[] = [
  {
    key: "instagram",
    label: "Instagram",
    host: "www.instagram.com",
    prefix: "/",
    placeholder: "@yourhandle",
  },
  {
    key: "facebook",
    label: "Facebook",
    host: "www.facebook.com",
    prefix: "/",
    placeholder: "yourpage",
  },
  {
    key: "twitter",
    label: "X / Twitter",
    host: "x.com",
    prefix: "/",
    placeholder: "@yourhandle",
  },
  {
    key: "linkedin",
    label: "LinkedIn",
    host: "www.linkedin.com",
    prefix: "/in/",
    placeholder: "your-name",
  },
  {
    key: "tiktok",
    label: "TikTok",
    host: "www.tiktok.com",
    prefix: "/@",
    placeholder: "@yourhandle",
  },
  {
    key: "youtube",
    label: "YouTube",
    host: "www.youtube.com",
    prefix: "/@",
    placeholder: "@yourchannel",
  },
];

/** Turn a handle, domain, or full URL into an https profile link. */
export function socialProfileHref(
  network: keyof SocialLinks,
  value: string,
): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const entry = SOCIAL_ENTRIES.find((item) => item.key === network);
  const stripped = trimmed.replace(/^@/, "");
  if (!entry) {
    return `https://${stripped}`;
  }

  const hostBare = /^(?:www\.)?[a-z0-9-]+\.[a-z.]{2,}/i;
  if (hostBare.test(stripped)) {
    return `https://${stripped.replace(/^\/\//, "")}`;
  }

  return `https://${entry.host}${entry.prefix}${stripped}`;
}

export function socialHandleLabel(raw: string, href: string): string {
  const fromRaw = raw.trim().replace(/^@/, "");
  if (fromRaw && !fromRaw.includes("/") && !fromRaw.includes(".")) {
    return `@${fromRaw}`;
  }
  try {
    const path = new URL(href).pathname.replace(/\/+$/, "");
    const last = path.split("/").filter(Boolean).pop();
    if (!last) return "";
    return `@${last.replace(/^@/, "")}`;
  } catch {
    return "";
  }
}

export function hasSocialLinks(social?: SocialLinks | null): boolean {
  if (!social) return false;
  return SOCIAL_ENTRIES.some(({ key }) => Boolean(social[key]?.trim()));
}

/** Renders optional social profile links for contact / footer sections. */
export function SocialLinksList({
  social,
  className = "",
  align = "left",
  emptyLabel,
}: {
  social?: SocialLinks | null;
  className?: string;
  align?: "left" | "center" | "right";
  emptyLabel?: string;
}) {
  if (!hasSocialLinks(social) || !social) {
    if (!emptyLabel) return null;
    return (
      <p
        className={`text-[var(--site-secondary)]/40 ${
          align === "center" ? "text-center" : ""
        } ${className}`}
      >
        {emptyLabel}
      </p>
    );
  }

  const alignClass =
    align === "center"
      ? "justify-center"
      : align === "right"
        ? "justify-end"
        : "justify-start";

  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-2 ${alignClass} ${className}`}>
      {SOCIAL_ENTRIES.map(({ key, label }) => {
        const raw = social[key]?.trim();
        if (!raw) return null;
        const href = socialProfileHref(key, raw);
        const handle = socialHandleLabel(raw, href);
        return (
          <li key={key}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="inline-flex items-center text-xs uppercase tracking-[0.18em] text-[var(--site-accent)] underline-offset-4 transition hover:text-[var(--site-secondary)] hover:underline"
            >
              {handle ? `${label} ${handle}` : label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export { SOCIAL_ENTRIES };
