/**
 * In-page anchors (#about_02, #hero_01, …) must always resolve to a section
 * that actually exists. Never assume `{type}_01` and never silently fall through
 * to the top of the page (the hero / “main front”).
 */

export interface AnchorSection {
  id: string;
  type: string;
  title?: string | null;
  props?: object | null;
}

function headingOf(section: AnchorSection): string {
  const props = (section.props ?? {}) as Record<string, unknown>;
  const raw = props.heading ?? props.headline;
  return typeof raw === "string" ? raw : "";
}

/** Letters+digits only so “Our Wines” matches “OUR WINES” / “Wines”. */
export function navNameKey(value: string | null | undefined): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function namesOverlap(label: string, section: AnchorSection): boolean {
  const want = navNameKey(label);
  if (want.length < 4) return false;
  const titles = [section.title, headingOf(section)].map(navNameKey).filter(Boolean);
  return titles.some(
    (have) =>
      have === want ||
      (have.length >= 4 && (want.includes(have) || have.includes(want))),
  );
}

export function sectionIdFromHref(href: string | null | undefined): string | null {
  const trimmed = (href ?? "").trim();
  if (!trimmed.startsWith("#") || trimmed === "#" || trimmed.startsWith("#top")) {
    return trimmed === "#top" ? "hero" : null;
  }
  try {
    return decodeURIComponent(trimmed.slice(1));
  } catch {
    return trimmed.slice(1);
  }
}

/**
 * Pick the section a menu button / hash should scroll to.
 * Order: exact id → title/heading match → first section of that type.
 * Returns null only when nothing of that type (or any match) exists.
 */
export function resolveSectionId(
  sections: readonly AnchorSection[],
  wanted: string | null | undefined,
  label?: string | null,
): string | null {
  if (!sections.length) return null;
  const raw = (wanted ?? "").replace(/^#/, "").trim();
  const exact = raw
    ? sections.find((section) => section.id === raw)
    : undefined;
  const hrefIsHero =
    exact?.type === "hero" ||
    raw === "hero" ||
    raw.startsWith("hero_");

  const want = navNameKey(label);
  const homeWord =
    want === "home" ||
    want === "main" ||
    want === "front" ||
    want === "mainfront" ||
    want === "explore" ||
    want === "welcome" ||
    want === "top";
  const named =
    label && !homeWord
      ? sections.find((section) => namesOverlap(label, section))
      : undefined;

  // A real id (about_02 vs about_03) always wins so two "Wines" pages stay
  // distinct. Label matching only repairs a stale Home/hero href.
  if (exact && !hrefIsHero) return exact.id;
  if (named && named.type !== "hero") return named.id;
  if (exact) return exact.id;

  const type = (raw.split("_")[0] || raw).toLowerCase();
  if (type) {
    const ofType = sections.filter(
      (section) => section.type.toLowerCase() === type,
    );
    if (ofType.length === 1) return ofType[0]!.id;
    if (ofType.length > 1) {
      if (label) {
        const named = ofType.find((section) => namesOverlap(label, section));
        if (named) return named.id;
      }
      return ofType[0]!.id;
    }
  }

  return null;
}

/** Hash for a live `<a href>`. Null when nothing on the page matches. */
export function hrefForSectionTarget(
  sections: readonly AnchorSection[],
  wanted: string | null | undefined,
  label?: string | null,
): string | null {
  const id = resolveSectionId(sections, wanted, label);
  return id ? `#${id}` : null;
}
