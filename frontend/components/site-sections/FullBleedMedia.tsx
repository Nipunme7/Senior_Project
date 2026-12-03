import type { ReactNode } from "react";
import {
  imagePositionClass,
  type ImagePosition,
} from "@/lib/media/image-fit";

export type FullBleedMediaMode = "show-all" | "fill-frame";

interface FullBleedMediaProps {
  mode: FullBleedMediaMode;
  src: string;
  alt: string;
  position?: ImagePosition;
  /** Optional dimming / fade layers (absolute, pointer-events none). */
  overlays?: ReactNode;
  children: ReactNode;
  /** Extra section classes (background, etc.). */
  className?: string;
  /** id for in-page scroll targets. */
  id?: string;
  /**
   * Minimum band height for fill-frame only (viewport fraction).
   * Show-all sizes to the photo — never a fixed phone hack.
   */
  fillMinClassName?: string;
}

/**
 * Shared full-bleed photo + copy layout.
 *
 * show-all: photo keeps its aspect ratio (no crop). Copy sits under the
 * photo in normal document flow — works for any aspect ratio / viewport.
 *
 * fill-frame: photo covers a viewport-tall band; copy overlays the media
 * (classic cinematic hero). May crop edges.
 */
export function FullBleedMedia({
  mode,
  src,
  alt,
  position = "center",
  overlays = null,
  children,
  className = "",
  id,
  fillMinClassName = "min-h-[100svh]",
}: FullBleedMediaProps) {
  const pos = imagePositionClass(position);

  if (mode === "show-all") {
    return (
      <section
        id={id}
        className={`site-media-plane site-media-plane--show-all site-hero-bleed bg-[var(--site-primary)] ${className}`.trim()}
      >
        <div className="site-media-plane__media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={alt} src={src} className={`site-media-plane__img ${pos}`} />
        </div>
        {overlays}
        <div className="site-media-plane__copy">{children}</div>
      </section>
    );
  }

  return (
    <section
      id={id}
      className={`site-media-plane site-media-plane--fill site-hero-bleed ${fillMinClassName} bg-[var(--site-primary)] ${className}`.trim()}
    >
      <div className="site-media-plane__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={alt}
          src={src}
          className={`site-media-plane__img site-media-plane__img--cover ${pos}`}
        />
      </div>
      {overlays}
      <div className="site-media-plane__copy">{children}</div>
    </section>
  );
}
