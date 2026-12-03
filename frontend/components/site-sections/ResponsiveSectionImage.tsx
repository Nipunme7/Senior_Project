import type { MediaAsset } from "@/lib/types/website-config";

interface ResponsiveSectionImageProps {
  desktop: MediaAsset;
  /** When set and different from desktop, shown below the `md` breakpoint. */
  mobile?: MediaAsset | null;
  /**
   * cover = crop to fill the frame (absolute inset).
   * contain = show the entire photo at natural height (no crop).
   */
  fit: "cover" | "contain";
  positionClass: string;
  /** Extra classes for the cover absolute layer (e.g. grid cell). */
  coverClassName?: string;
  /** Extra classes for the contain in-flow image. */
  containClassName?: string;
}

/**
 * Same desktop photo by default; optional phone-specific asset below `md`.
 * Contain never forces a phone cover crop — full photo on every viewport.
 */
export function ResponsiveSectionImage({
  desktop,
  mobile,
  fit,
  positionClass,
  coverClassName = "col-start-1 row-start-1 absolute inset-0 h-full w-full object-cover",
  containClassName = "col-start-1 row-start-1 h-auto w-full object-contain",
}: ResponsiveSectionImageProps) {
  const useMobile = Boolean(mobile?.url && mobile.url !== desktop.url);
  const baseClass =
    fit === "cover"
      ? `${coverClassName} ${positionClass}`
      : `${containClassName} ${positionClass}`;

  if (!useMobile || !mobile) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt={desktop.alt}
        src={desktop.url}
        data-media-role="shared"
        className={baseClass}
      />
    );
  }

  // Strip standalone display tokens so mobile/desktop mutual exclusion never collides.
  const swapBase = baseClass
    .split(/\s+/)
    .filter((token) => token && token !== "block" && token !== "hidden")
    .join(" ");

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={mobile.alt || desktop.alt}
        src={mobile.url}
        data-media-role="mobile"
        className={`${swapBase} site-responsive-img--mobile md:hidden`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={desktop.alt}
        src={desktop.url}
        data-media-role="desktop"
        className={`${swapBase} site-responsive-img--desktop hidden md:block`}
      />
    </>
  );
}
