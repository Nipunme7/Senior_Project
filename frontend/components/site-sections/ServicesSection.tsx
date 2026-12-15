import type { MediaAsset, ServicesSectionConfig } from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import { mitCard, sectionPadProps } from "@/components/site-sections/mit-ui";
import { firstImage } from "@/lib/media";
import {
  imageFitClass,
  imagePositionClass,
  normalizeImageFit,
  normalizeImagePosition,
} from "@/lib/media/image-fit";
import {
  SectionIntro,
  normalizeSectionTextAlign,
} from "@/components/site-sections/SectionIntro";
import { MediaBand } from "@/components/site-sections/MediaBand";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";

/**
 * Ported from HyperUI feature grids (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/feature-grids
 */

function serviceImageForIndex(images: MediaAsset[], index: number): MediaAsset | undefined {
  return images[index];
}

function FeatureIcon() {
  return (
    <div className="inline-flex rounded-lg bg-[var(--site-secondary)]/10 p-3 text-[var(--site-secondary)]/70">
      <svg
        aria-hidden
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="1.5"
        stroke="currentColor"
        className="size-6"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"
        />
      </svg>
    </div>
  );
}

export function ServicesSection({
  id,
  variant,
  props,
  media,
  mobileMedia = [],
}: SectionComponentProps<ServicesSectionConfig>) {
  const heading = props.heading ?? "Services";
  const subheading = props.subheading?.trim() ?? "";
  const align = normalizeSectionTextAlign(props.textAlign, "center");
  const pad = sectionPadProps(props.sectionHeight);
  const items = props.items ?? [];
  const images = media.filter((asset) => asset.type === "image");
  const mobileImages = mobileMedia.filter((asset) => asset.type === "image");
  const mobileImage = firstImage(mobileMedia) ?? undefined;
  // Contain by default so product photos (bottles, plates) aren't chopped.
  const fit = normalizeImageFit(props.imageFit, "contain");
  const position = normalizeImagePosition(props.imagePosition, "center");
  const positionClass = imagePositionClass(position);
  const photoContainClass = `mb-4 h-auto w-full rounded bg-[var(--site-secondary)]/5 ${imageFitClass("contain")}`;
  const photoCoverClass = `mb-4 aspect-[4/3] w-full rounded bg-[var(--site-secondary)]/5 ${imageFitClass("cover")}`;
  const intro = (
    <SectionIntro
      heading={heading}
      subheading={subheading}
      align={align}
      typography={props}
    />
  );

  // Legacy empty offer page — % media band (full photo by default).
  if (items.length === 0) {
    const heroImage = images[0];
    if (heroImage) {
      return (
        <MediaBand
          id={id}
          kind="band"
          desktop={heroImage}
          mobile={mobileImage}
          fit={fit}
          fitFallback="contain"
          position={position}
          sectionHeight={props.sectionHeight}
          href={props.imageHref}
          veil={<div className="absolute inset-0 bg-black/30" aria-hidden />}
        >
          <SectionIntro
            heading={heading}
            subheading={subheading}
            align={align}
            tone="onDark"
            size="lg"
            className="mb-0"
            typography={props}
            placement="overlay"
          />
        </MediaBand>
      );
    }
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          {intro}
        </div>
      </section>
    );
  }

  if (variant === "list" || variant === "numbered-list") {
    // HyperUI feature-grids/2 — list with content
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8">
            <div className="col-span-1 min-w-0">{intro}</div>
            <div className="min-w-0 space-y-5 sm:space-y-6">
              {items.map((item, index) => (
                <div key={item.name} className="flex items-start gap-4">
                  <div className="shrink-0 rounded-lg bg-[var(--site-secondary)]/10 p-3 text-[var(--site-secondary)]/70">
                    {variant === "numbered-list" ? (
                      <span className="flex size-6 items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                    ) : (
                      <svg
                        aria-hidden
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        className="size-6"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"
                        />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold break-words text-[var(--site-secondary)]">
                      {item.name}
                    </h3>
                    {item.description ? (
                      <p className="mt-1 break-words text-[var(--site-secondary)]/70">
                        {item.description}
                      </p>
                    ) : null}
                    {item.price ? (
                      <p className="mt-2 text-sm font-medium text-[var(--site-accent)]">
                        {item.price}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "photo-cards" || variant === "alternating-rows") {
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          {intro}
          <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-8 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 md:gap-8">
            {items.map((item, index) => {
              const asset = serviceImageForIndex(images, index);
              const mobileAsset =
                mobileImages[index] ??
                (items.length === 1 ? mobileImages[0] : undefined);
              return (
                <article key={item.name} className={mitCard}>
                  {asset ? (
                    <ResponsiveSectionImage
                      desktop={asset}
                      mobile={mobileAsset}
                      fit={fit}
                      positionClass={positionClass}
                      containClassName={photoContainClass}
                      coverClassName={photoCoverClass}
                    />
                  ) : (
                    <FeatureIcon />
                  )}
                  <h3 className="mt-4 text-lg font-semibold break-words text-[var(--site-secondary)]">
                    {item.name}
                  </h3>
                  {item.description ? (
                    <p className="mt-2 break-words text-pretty text-[var(--site-secondary)]/70">
                      {item.description}
                    </p>
                  ) : null}
                  {item.price ? (
                    <p className="mt-4 text-sm font-medium text-[var(--site-accent)]">
                      {item.price}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // Default / icon-grid / cards / bento → HyperUI feature-grids/1
  return (
    <section id={id} className="bg-[var(--site-primary)]">
      <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
        {intro}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-8 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 md:gap-8">
          {items.map((item) => (
            <div key={item.name} className={mitCard}>
              <FeatureIcon />
              <h3 className="mt-4 text-lg font-semibold break-words text-[var(--site-secondary)]">
                {item.name}
              </h3>
              {item.description ? (
                <p className="mt-2 break-words text-pretty text-[var(--site-secondary)]/70">
                  {item.description}
                </p>
              ) : null}
              {item.price ? (
                <p className="mt-4 text-sm font-medium text-[var(--site-accent)]">
                  {item.price}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
