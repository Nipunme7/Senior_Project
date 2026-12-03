import type { SectionType } from "@/lib/types/website-config";

/**
 * Story-site prototype (feature/story-prototype).
 * One-page scroll: front → offer → about → extra.
 * Navbar links are in-page anchors (not separate routes) for MVP.
 */

/** At least this many photos in each story beat. */
export const STORY_MIN_PHOTOS_PER_BEAT = 1;

/** Soft total floor (4 beats × 1). Extra photos per beat are allowed. */
export const STORY_MIN_PHOTOS = 4;

/** Locked section arc for every generated site in this prototype. */
export const STORY_SECTION_TYPES: SectionType[] = [
  "navbar",
  "hero",
  "services",
  "about",
  "contact",
  "footer",
];

export type StoryPhotoRole = "front" | "offer" | "about" | "extra";

export const STORY_PHOTO_ROLES: {
  id: StoryPhotoRole;
  label: string;
  hint: string;
  descriptionPrefix: string;
}[] = [
  {
    id: "front",
    label: "1 · Front page",
    hint: "Hero shots — space, product, or vibe. Add as many as you want.",
    descriptionPrefix: "Front page / hero",
  },
  {
    id: "offer",
    label: "2 · What you offer",
    hint: "Menu, services, products, or work samples. Multiple photos OK.",
    descriptionPrefix: "What we offer",
  },
  {
    id: "about",
    label: "3 · About / story",
    hint: "People, place, or building. Multiple photos OK.",
    descriptionPrefix: "About / story",
  },
  {
    id: "extra",
    label: "4 · Extra / visit",
    hint: "Atmosphere or visit details for the closing beat. Multiple OK.",
    descriptionPrefix: "Extra / visit",
  },
];

const ROLE_TAG_RE = /\[story:(front|offer|about|extra)\]/i;

export function storyRoleTag(role: StoryPhotoRole): string {
  return `[story:${role}]`;
}

export function storyRoleFromDescription(
  description?: string | null,
): StoryPhotoRole | null {
  const match = ROLE_TAG_RE.exec(description ?? "");
  if (!match) return null;
  return match[1].toLowerCase() as StoryPhotoRole;
}

export function countPhotosByRole(
  rows: { type: string; description?: string | null }[],
): Record<StoryPhotoRole, number> {
  const counts: Record<StoryPhotoRole, number> = {
    front: 0,
    offer: 0,
    about: 0,
    extra: 0,
  };
  for (const row of rows) {
    if (row.type === "video") continue;
    const role = storyRoleFromDescription(row.description);
    if (role) counts[role] += 1;
  }
  return counts;
}

/** Ready when every beat has at least STORY_MIN_PHOTOS_PER_BEAT images. */
export function storyPhotosReady(
  rows: { type: string; description?: string | null }[],
): boolean {
  const counts = countPhotosByRole(rows);
  return STORY_PHOTO_ROLES.every(
    (role) => counts[role.id] >= STORY_MIN_PHOTOS_PER_BEAT,
  );
}

export function formatStoryMediaDescription(
  role: StoryPhotoRole,
  note?: string,
  fileName?: string,
): string {
  const roleMeta =
    STORY_PHOTO_ROLES.find((item) => item.id === role) ?? STORY_PHOTO_ROLES[0];
  const detail = note?.trim() || fileName || "photo";
  return `${storyRoleTag(role)} ${roleMeta.descriptionPrefix} — ${detail}`;
}

/** Scroll-nav labels matching the story beats (hrefs match section ids). */
export const STORY_NAV_LINKS = [
  { label: "Offer", href: "#services_01" },
  { label: "Story", href: "#about_01" },
  { label: "Visit", href: "#contact_01" },
] as const;

export const STORY_GENERATION_HINT =
  "STORY PROTOTYPE: Build a one-page scroll site like premium local brands " +
  "(winery / product / restaurant references). Beat order is fixed: " +
  "(1) full-bleed front/hero, (2) what you offer (services), " +
  "(3) about/story, (4) visit/contact extras. " +
  "Navbar links must be in-page anchors to those beats only — not separate pages. " +
  "Media descriptions may include [story:front|offer|about|extra] tags — " +
  "prefer those photos for the matching beat; multiple photos per beat are OK.";
