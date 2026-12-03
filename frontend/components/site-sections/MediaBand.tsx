import type { ReactNode } from "react";
import type { MediaAsset } from "@/lib/types/website-config";
import {
  imagePositionClass,
  normalizeImageFit,
  normalizeImagePosition,
  type ImageFit,
  type ImagePosition,
} from "@/lib/media/image-fit";
import { mediaBandHeightStyle } from "@/components/site-sections/mit-ui";

interface MediaBandProps {
  desktop: MediaAsset;
  mobile?: MediaAsset | null;
  fit?: ImageFit | string | null;
  /** Default contain — full photo, % width, identical on laptop and ultrawide. */
  fitFallback?: ImageFit;
  position?: ImagePosition | string | null;
  veil?: ReactNode;
  children?: ReactNode;
  className?: string;
  id?: string;
  /** hero = taller first-screen mobile band; band = content photo band. */
  kind?: "hero" | "band";
  /** Same 1–10 slider as padded sections; shortens the photo band’s height. */
  sectionHeight?: number | string | null;
}

/**
 * Full-width photo band sized by percentage of the viewport width.
 * Tablet+ keeps one composition (no svh crop that changes on big monitors).
 * Phone uses CSS grid stacking when copy is present so overlaid content expands
 * naturally without clipping; optional mobile asset swaps below md.
 */
export function MediaBand({
  desktop,
  mobile,
  fit,
  fitFallback = "contain",
  position,
  veil = null,
  children = null,
  className = "",
  id,
  kind = "band",
  sectionHeight,
}: MediaBandProps) {
  const resolvedFit = normalizeImageFit(fit, fitFallback);
  const pos = imagePositionClass(
    normalizeImagePosition(position, "center"),
  );
  const showAll = resolvedFit === "contain";
  const useMobile = Boolean(mobile?.url && mobile.url !== desktop.url);
  const heightStyle = mediaBandHeightStyle(sectionHeight);

  const imgClass = `site-media-band__img ${pos}`;

  return (
    <section
      id={id}
      data-has-copy={children ? "true" : "false"}
      data-band-h={heightStyle ? "true" : undefined}
      className={`site-media-band site-media-band--${kind} site-hero-bleed ${
        showAll ? "site-media-band--show-all" : "site-media-band--fill"
      } ${heightStyle ? "site-media-band--h" : ""} ${className}`.trim()}
      style={heightStyle}
    >
      <div className="site-media-band__frame">
        {/* Phone-only letterbox filler: blurred copy of the same photo behind the
            uncropped image. Hidden at md+ by CSS. */}
        {kind === "band" && showAll && children ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            aria-hidden="true"
            src={useMobile && mobile ? mobile.url : desktop.url}
            className="site-media-band__backdrop"
          />
        ) : null}
        {useMobile && mobile ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={mobile.alt || desktop.alt}
              src={mobile.url}
              data-media-role="mobile"
              className={`${imgClass} site-media-band__img--mobile md:hidden`}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={desktop.alt}
              src={desktop.url}
              data-media-role="desktop"
              className={`${imgClass} site-media-band__img--desktop hidden md:block`}
            />
          </>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={desktop.alt}
            src={desktop.url}
            data-media-role="shared"
            className={`${imgClass} site-media-band__img--single`}
          />
        )}
        {veil ? <div className="site-media-band__veil">{veil}</div> : null}
        {children ? (
          <div className="site-media-band__copy">
            {/* Keep overlay copy on the preview-width rail; photo can go full-bleed live. */}
            <div className="site-rail relative h-full">{children}</div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
