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
import { normalizeOwnerHref } from "@/lib/sites/text-hrefs";

interface MediaBandProps {
  desktop: MediaAsset;
  mobile?: MediaAsset | null;
  /** Still frame behind a video while it loads (usually the section photo). */
  poster?: MediaAsset | null;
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
  /** Optional click-through on the photo (copy overlay stays clickable). */
  href?: string;
}

function BandVisual({
  asset,
  className,
  alt,
  role,
  posterUrl,
}: {
  asset: MediaAsset;
  className: string;
  alt: string;
  role: string;
  posterUrl?: string;
}) {
  if (asset.type === "video") {
    return (
      <video
        className={className}
        data-media-role={role}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster={posterUrl}
        src={asset.url}
        aria-label={alt}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={asset.url} data-media-role={role} className={className} />
  );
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
  poster = null,
  fit,
  fitFallback = "contain",
  position,
  veil = null,
  children = null,
  className = "",
  id,
  kind = "band",
  sectionHeight,
  href,
}: MediaBandProps) {
  const isVideo = desktop.type === "video";
  // Video has no useful intrinsic box until it loads — cover + 16/9 keeps
  // overlay copy from collapsing into a one-letter column.
  const resolvedFit = isVideo
    ? "cover"
    : normalizeImageFit(fit, fitFallback);
  const pos = imagePositionClass(
    normalizeImagePosition(position, "center"),
  );
  const showAll = resolvedFit === "contain";
  const posterUrl =
    poster?.type === "image"
      ? poster.url
      : desktop.type === "image"
        ? desktop.url
        : undefined;
  const useMobile = Boolean(mobile?.url && mobile.url !== desktop.url);
  const heightStyle = mediaBandHeightStyle(sectionHeight);
  const photoHref = normalizeOwnerHref(href);

  const imgClass = `site-media-band__img ${pos}`;

  return (
    <section
      id={id}
      data-has-copy={children ? "true" : "false"}
      data-band-h={heightStyle ? "true" : undefined}
      className={`site-media-band site-media-band--${kind} site-hero-bleed ${showAll ? "site-media-band--show-all" : "site-media-band--fill"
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
            <BandVisual
              asset={mobile}
              alt={mobile.alt || desktop.alt}
              role="mobile"
              posterUrl={posterUrl}
              className={`${imgClass} site-media-band__img--mobile md:hidden`}
            />
            <BandVisual
              asset={desktop}
              alt={desktop.alt}
              role="desktop"
              posterUrl={posterUrl}
              className={`${imgClass} site-media-band__img--desktop hidden md:block`}
            />
          </>
        ) : (
          <BandVisual
            asset={desktop}
            alt={desktop.alt}
            role="shared"
            posterUrl={posterUrl}
            className={`${imgClass} site-media-band__img--single`}
          />
        )}
        {photoHref ? (
          <a
            href={photoHref}
            aria-label="Open photo link"
            className="absolute inset-0 z-[1]"
            {...(/^https?:\/\//i.test(photoHref)
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          />
        ) : null}
        {veil ? <div className="site-media-band__veil">{veil}</div> : null}
        {children ? (
          <div className="site-media-band__copy relative z-[2]">
            {/* Full photo stage so Left↔Right 0–100 is the band, not the 64rem rail.
                container-name stays site-rail so overlay cqw fonts still clamp. */}
            <div className="site-overlay-stage">{children}</div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
