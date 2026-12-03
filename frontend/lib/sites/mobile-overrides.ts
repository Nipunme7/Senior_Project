import type {
  PhoneOverrideValue,
  SectionMobileProps,
  SiteSection,
} from "@/lib/types/website-config";
import type { PreviewDeviceId } from "@/lib/preview/preview-viewport";

/**
 * Style / position keys an owner can set for PHONE ONLY (below md, <768px).
 * Wording, links, labels and media stay shared. Keep in sync with
 * `PHONE_OVERRIDABLE_PROP_KEYS` in backend/schemas/website_config.py.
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
  // Navbar / footer sizing & layout
  "brandSize",
  "linkSize",
  "ctaSize",
  "barHeight",
  "brandFont",
  "linkFont",
  "brandSide",
  "linksAlign",
  "linkGap",
] as const;

const OVERRIDABLE = new Set<string>(PHONE_OVERRIDABLE_PROP_KEYS);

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
 * Unknown keys are ignored so content can never be overridden.
 */
export function mergePhoneProps<T extends object>(
  props: T,
  phone: SectionMobileProps | null | undefined,
): T {
  if (!phone) return props;
  const merged: Record<string, unknown> = { ...(props as object) };
  for (const [key, value] of Object.entries(phone)) {
    if (!OVERRIDABLE.has(key) || !isScalar(value)) continue;
    merged[key] = value;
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

/**
 * Apply an editor patch for the active device.
 * - Phone: style/position keys go ONLY to `mobileProps`; content keys go to `props`.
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

  const sharedPatch: Record<string, unknown> = {};
  const phone: SectionMobileProps = { ...phoneOverridesOf(section) };

  for (const [key, value] of Object.entries(patch)) {
    if (!OVERRIDABLE.has(key)) {
      sharedPatch[key] = value;
      continue;
    }
    if (value === undefined || value === null || !isScalar(value)) {
      // Cleared on phone → fall back to the shared (desktop) value.
      delete phone[key];
    } else {
      phone[key] = value;
    }
  }

  const next = {
    ...section,
    props: { ...section.props, ...sharedPatch },
  } as SiteSection;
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
