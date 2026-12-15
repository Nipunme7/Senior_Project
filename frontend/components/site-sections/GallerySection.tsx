import type { GallerySectionConfig, MediaAsset } from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import {
  imageFitClass,
  imagePositionClass,
  normalizeImageFit,
  normalizeImagePosition,
} from "@/lib/media/image-fit";
import { sectionPadProps } from "@/components/site-sections/mit-ui";
import {
  SectionIntro,
  normalizeSectionTextAlign,
} from "@/components/site-sections/SectionIntro";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";
import { LinkedMedia } from "@/components/site-sections/LinkedText";
import { resolvePhotoHref } from "@/lib/sites/text-hrefs";

/**
 * Gallery using HyperUI product-collection / rounded grid patterns (MIT).
 */

function GalleryImage({
  asset,
  mobileAsset,
  className,
  href,
}: {
  asset: MediaAsset;
  mobileAsset?: MediaAsset;
  className?: string;
  href?: string;
}) {
  const photo = (
    mobileAsset?.url && mobileAsset.url !== asset.url ? (
      <ResponsiveSectionImage
        desktop={asset}
        mobile={mobileAsset}
        fit="contain"
        positionClass=""
        containClassName={className ?? "h-auto w-full object-contain"}
      />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={asset.url} alt={asset.alt} className={className} />
    )
  );
  return <LinkedMedia href={href}>{photo}</LinkedMedia>;
}

export function GallerySection({
  id,
  variant,
  props,
  media,
  mobileMedia = [],
}: SectionComponentProps<GallerySectionConfig>) {
  const heading = props.heading ?? "Gallery";
  const subheading = props.subheading?.trim() ?? "";
  const align = normalizeSectionTextAlign(props.textAlign, "center");
  const pad = sectionPadProps(props.sectionHeight);
  const images = media.filter((asset) => asset.type === "image");
  const mobileImages = mobileMedia.filter((asset) => asset.type === "image");
  const fit = normalizeImageFit(props.imageFit, "contain");
  const position = normalizeImagePosition(props.imagePosition, "center");
  const fitPos = `${imageFitClass(fit)} ${imagePositionClass(position)}`;
  const showAll = fit === "contain";
  const intro = (
    <SectionIntro
      heading={heading}
      subheading={subheading}
      align={align}
      typography={props}
    />
  );

  if (images.length === 0) {
    return null;
  }

  if (variant === "featured") {
    const [featured, ...rest] = images;
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          {intro}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3">
            <div className="min-w-0 overflow-hidden rounded-lg bg-[var(--site-secondary)]/5 sm:col-span-2 md:row-span-2">
              <GalleryImage
                asset={featured}
                mobileAsset={mobileImages[0]}
                href={resolvePhotoHref(props, featured.id)}
                className={
                  showAll
                    ? `h-auto w-full ${fitPos}`
                    : `aspect-[4/3] h-full w-full md:aspect-auto md:min-h-full ${fitPos}`
                }
              />
            </div>
            {rest.map((asset, restIndex) => (
              <div
                key={asset.id}
                className="min-w-0 overflow-hidden rounded-lg bg-[var(--site-secondary)]/5"
              >
                <GalleryImage
                  asset={asset}
                  mobileAsset={mobileImages[restIndex + 1]}
                  href={resolvePhotoHref(props, asset.id)}
                  className={
                    showAll
                      ? `h-auto w-full ${fitPos}`
                      : `aspect-[4/3] w-full ${fitPos}`
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "masonry" || variant === "lookbook") {
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          {intro}
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {images.map((asset, index) => (
              <div
                key={asset.id}
                className="mb-4 overflow-hidden rounded-lg break-inside-avoid bg-[var(--site-secondary)]/5"
              >
                <GalleryImage
                  asset={asset}
                  mobileAsset={mobileImages[index]}
                  href={resolvePhotoHref(props, asset.id)}
                  className={
                    showAll
                      ? `h-auto w-full ${fitPos}`
                      : `w-full ${fitPos} ${index % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"}`
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Default HyperUI-style product grid — % width, full photo by default.
  return (
    <section id={id} className="bg-[var(--site-primary)]">
      <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
        {intro}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {images.map((asset, index) => (
            <div
              key={asset.id}
              className="min-w-0 overflow-hidden rounded-lg bg-[var(--site-secondary)]/5"
            >
              <GalleryImage
                asset={asset}
                mobileAsset={mobileImages[index]}
                href={resolvePhotoHref(props, asset.id)}
                className={
                  showAll
                    ? `h-auto w-full ${fitPos}`
                    : `aspect-square w-full ${fitPos}`
                }
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
