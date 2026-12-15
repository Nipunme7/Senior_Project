import type {
  PhoneBlockLayout,
  PhoneOverrideValue,
  SectionMobileProps,
  SiteSection,
} from "@/lib/types/website-config";
import type { PreviewDeviceId } from "@/lib/preview/preview-viewport";

/**
 * Keys an owner can set for PHONE ONLY (below md, <768px).
 * Includes layout AND copy so Phone view never overwrites tablet/laptop/desktop.
 * Keep in sync with `PHONE_OVERRIDABLE_PROP_KEYS` in
 * backend/schemas/website_config.py.
 */
export const PHONE_OVERRIDABLE_PROP_KEYS = [
  // Shared typography / placement
  "textOffsetX",
  "textOffsetY",
  "textAlign",
  "titleAlign",
  "headingAlign",
  "subheadingAlign",
  "bodyAlign",
  "headingSize",
  "subheadingSize",
  "headingFont",
  "subheadingFont",
  "headingColor",
  "subheadingColor",
  "titleSize",
  "titleFont",
  "titleColor",
  "bodySize",
  "imageSize",
  "imageOffsetX",
  "imageOffsetY",
  "sectionHeight",
  // Photo framing
  "imageFit",
  "imagePosition",
  "mediaVeil",
  "bottomFade",
  // Hero spacing / buttons look
  "sideInset",
  "verticalInset",
  "ctaStyle",
  "secondaryCtaStyle",
  "ctaSize",
  "secondaryCtaSize",
  "ctaColor",
  "ctaBackgroundColor",
  "secondaryCtaColor",
  "secondaryCtaBackgroundColor",
  // Navbar / footer sizing & layout
  "brandSize",
  "linkSize",
  "linkColor",
  "barHeight",
  "brandFont",
  "linkFont",
  "brandSide",
  "linksAlign",
  "linkGap",
  "brandOffsetX",
  "brandOffsetY",
  // Copy / labels — phone-only so wording edits do not leak to other modes
  "heading",
  "subheading",
  "titleText",
  "body",
  "eyebrow",
  "headline",
  "subheadline",
  "ctaLabel",
  "secondaryCtaLabel",
  "ctaHref",
  "secondaryCtaHref",
  "tagline",
  "brandName",
  "copyright",
  "address",
  "phone",
  "email",
  "hours",
  "pullQuote",
  "caption",
  "kicker",
  "description",
  "quote",
  "name",
  "role",
  "location",
  "buttonLabel",
] as const;

const OVERRIDABLE = new Set<string>(PHONE_OVERRIDABLE_PROP_KEYS);

/** Per-block fields a phone can override (layout + copy). */
const BLOCK_OVERRIDE_KEYS = [
  "size",
  "align",
  "font",
  "color",
  "backgroundColor",
  "offsetX",
  "offsetY",
  "kind",
  "text",
  "href",
  "style",
] as const;

type BlockRecord = Record<string, unknown>;

function asBlockArray(value: unknown): BlockRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is BlockRecord =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
}

function pickBlockOverride(block: BlockRecord | undefined): PhoneBlockLayout {
  const out: PhoneBlockLayout = {};
  if (!block) return out;
  for (const key of BLOCK_OVERRIDE_KEYS) {
    const value = block[key];
    if (key === "size" || key === "offsetX" || key === "offsetY") {
      if (typeof value === "number" && Number.isFinite(value)) out[key] = value;
    } else if (typeof value === "string" && value) {
      out[key] = value;
    }
  }
  return out;
}

function phoneBlockDiff(
  nextBlock: BlockRecord,
  desktopBlock: BlockRecord | undefined,
  previous: PhoneBlockLayout | undefined,
): PhoneBlockLayout {
  const nextOverride = pickBlockOverride(nextBlock);
  const desktopOverride = pickBlockOverride(desktopBlock);
  const merged: PhoneBlockLayout = { ...(previous ?? {}) };
  for (const key of BLOCK_OVERRIDE_KEYS) {
    const value = nextOverride[key];
    if (value === undefined) continue;
    if (desktopBlock && value === desktopOverride[key]) delete merged[key];
    else (merged as BlockRecord)[key] = value;
  }
  return merged;
}

function splitPhoneContentBlocks(
  desktopBlocks: unknown,
  nextBlocks: unknown,
  previousPhone: unknown,
): PhoneBlockLayout[] {
  const desktop = asBlockArray(desktopBlocks);
  const next = asBlockArray(nextBlocks);
  const prev = Array.isArray(previousPhone)
    ? (previousPhone as PhoneBlockLayout[])
    : [];
  const phone = next.map((block, index) =>
    phoneBlockDiff(block, desktop[index], prev[index]),
  );
  const lengthChanged = next.length !== desktop.length;
  const hasOverride =
    lengthChanged || phone.some((row) => Object.keys(row).length > 0);
  return hasOverride ? phone : [];
}

function mergePhoneContentBlocks(
  desktopBlocks: unknown,
  phoneLayouts: unknown,
): BlockRecord[] | unknown {
  if (!Array.isArray(phoneLayouts)) return desktopBlocks;
  const desktop = asBlockArray(desktopBlocks);
  const count = Math.max(desktop.length, phoneLayouts.length);
  const out: BlockRecord[] = [];
  for (let index = 0; index < count; index += 1) {
    const overlay = pickBlockOverride(phoneLayouts[index] as BlockRecord);
    const base = desktop[index];
    if (!base) {
      if (overlay.text || overlay.kind) out.push(overlay as BlockRecord);
      continue;
    }
    if (!Object.keys(overlay).length) {
      out.push(base);
      continue;
    }
    const next: BlockRecord = { ...base };
    for (const [key, value] of Object.entries(overlay)) {
      if (key === "text" && value === "") continue;
      next[key] = value;
    }
    out.push(next);
  }
  return out;
}

export function isPhoneOverridableKey(key: string): boolean {
  return OVERRIDABLE.has(key);
}

function isScalar(value: unknown): value is PhoneOverrideValue {
  return (
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  );
}

/** Phone overrides actually set on a section (empty object when none). */
export function phoneOverridesOf(section: SiteSection): SectionMobileProps {
  return section.mobileProps ?? {};
}

export function hasPhoneOverrides(section: SiteSection): boolean {
  return Object.keys(phoneOverridesOf(section)).length > 0;
}

/**
 * Props as the phone sees them: `props` with `mobileProps` merged on top.
 * Unknown keys are ignored.
 */
export function mergePhoneProps<T extends object>(
  props: T,
  phone: SectionMobileProps | null | undefined,
): T {
  if (!phone) return props;
  const merged: Record<string, unknown> = { ...(props as object) };
  for (const [key, value] of Object.entries(phone)) {
    if (key === "contentBlocks" || key === "paragraphs" || key === "textHrefs") {
      continue;
    }
    if (!OVERRIDABLE.has(key) || !isScalar(value)) continue;
    merged[key] = value;
  }
  if (Array.isArray(phone.contentBlocks)) {
    const blocks = mergePhoneContentBlocks(
      (props as { contentBlocks?: unknown }).contentBlocks,
      phone.contentBlocks,
    );
    if (blocks !== undefined) merged.contentBlocks = blocks;
  }
  if (Array.isArray(phone.paragraphs)) {
    merged.paragraphs = phone.paragraphs;
  }
  if (
    phone.textHrefs &&
    typeof phone.textHrefs === "object" &&
    !Array.isArray(phone.textHrefs)
  ) {
    merged.textHrefs = phone.textHrefs;
  }
  return merged as T;
}

/** Section whose `props` are what the phone renders. */
export function sectionWithPhoneProps<T extends SiteSection>(section: T): T {
  if (!hasPhoneOverrides(section)) return section;
  return {
    ...section,
    props: mergePhoneProps(section.props, section.mobileProps),
  } as T;
}

/**
 * Section as the editor should show it for the active preview device:
 * phone view shows phone-merged values, every other device shows `props`.
 */
export function sectionForDevice(
  section: SiteSection,
  device: PreviewDeviceId,
): SiteSection {
  return device === "mobile" ? sectionWithPhoneProps(section) : section;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isHrefMap(value: unknown): value is Record<string, string> {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value as object).every((item) => typeof item === "string")
  );
}

/**
 * Apply an editor patch for the active device.
 * - Phone: every allowed key goes ONLY to `mobileProps`. Shared `props` stay put.
 * - Tablet / laptop / desktop: everything goes to `props`; `mobileProps` is untouched.
 */
export function applyPropsPatch(
  section: SiteSection,
  patch: Record<string, unknown>,
  device: PreviewDeviceId,
): SiteSection {
  if (device !== "mobile") {
    return {
      ...section,
      props: { ...section.props, ...patch },
    } as SiteSection;
  }

  const phone: SectionMobileProps = { ...phoneOverridesOf(section) };

  for (const [key, value] of Object.entries(patch)) {
    if (key === "contentBlocks" && Array.isArray(value)) {
      const overlay = splitPhoneContentBlocks(
        (section.props as { contentBlocks?: unknown }).contentBlocks,
        value,
        phone.contentBlocks,
      );
      if (overlay.length) phone.contentBlocks = overlay;
      else delete phone.contentBlocks;
      continue;
    }
    if (key === "paragraphs") {
      if (isStringArray(value)) phone.paragraphs = value;
      else delete phone.paragraphs;
      continue;
    }
    if (key === "textHrefs") {
      if (isHrefMap(value)) phone.textHrefs = value;
      else delete phone.textHrefs;
      continue;
    }
    if (!OVERRIDABLE.has(key)) {
      continue;
    }
    if (value === undefined || value === null || !isScalar(value)) {
      delete phone[key];
    } else {
      phone[key] = value;
    }
  }

  const next = { ...section } as SiteSection;
  if (Object.keys(phone).length > 0) {
    next.mobileProps = phone;
  } else {
    delete next.mobileProps;
  }
  return next;
}

/** Drop every phone override so phone matches the shared layout again. */
export function clearPhoneOverrides(section: SiteSection): SiteSection {
  if (!hasPhoneOverrides(section)) return section;
  const next = { ...section } as SiteSection;
  delete next.mobileProps;
  return next;
}
