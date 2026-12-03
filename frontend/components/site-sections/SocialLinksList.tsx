import type { SocialLinks } from "@/lib/types/website-config";

const SOCIAL_ENTRIES: { key: keyof SocialLinks; label: string }[] = [
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
  { key: "twitter", label: "X / Twitter" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "tiktok", label: "TikTok" },
  { key: "youtube", label: "YouTube" },
];

function normalizeHref(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("@")) {
    return `https://instagram.com/${trimmed.slice(1)}`;
  }
  return `https://${trimmed}`;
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
}: {
  social?: SocialLinks | null;
  className?: string;
  align?: "left" | "center" | "right";
}) {
  if (!hasSocialLinks(social) || !social) return null;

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
        const href = normalizeHref(raw);
        return (
          <li key={key}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center text-xs uppercase tracking-[0.18em] text-[var(--site-accent)] transition hover:text-[var(--site-secondary)]"
            >
              {label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export { SOCIAL_ENTRIES };
