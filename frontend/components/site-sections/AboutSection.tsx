import type { AboutSectionConfig } from "@/lib/types/website-config";
import { firstImage } from "@/lib/media";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import { MediaImage } from "@/components/site-sections/MediaImage";
import {
  imageFitClass,
  imagePositionClass,
  normalizeImageFit,
  normalizeImagePosition,
  splitImageFrameStyle,
  splitImageGridVars,
  splitImageOffsetStyle,
} from "@/lib/media/image-fit";
import { paragraphsFromProps } from "@/lib/sites/section-copy";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";
import { MediaBand } from "@/components/site-sections/MediaBand";
import { LinkedMedia } from "@/components/site-sections/LinkedText";
import { resolvePhotoHref } from "@/lib/sites/text-hrefs";
import { sectionPadProps } from "@/components/site-sections/mit-ui";
import {
  SectionIntro,
  normalizeSectionTextAlign,
  sectionTextAlignClass,
} from "@/components/site-sections/SectionIntro";

/**
 * Ported from HyperUI marketing sections (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/sections/1.html
 * fullscreen-image: full-bleed photo band (same language as hero media plane).
 */

export function AboutSection({
  id,
  variant,
  props,
  media,
  mobileMedia = [],
}: SectionComponentProps<AboutSectionConfig>) {
  const heading = props.heading ?? "Our Story";
  const subheading = (props.subheading ?? "").trim();
  const titleText = (props.titleText ?? "").trim();
  const paragraphs = paragraphsFromProps(props);
  const align = normalizeSectionTextAlign(
    props.textAlign,
    variant === "fullscreen-image" ? "center" : "left",
  );
  const image = firstImage(media);
  const mobileImage = firstImage(mobileMedia) ?? undefined;
  // Prefer show-full — % width, full photo, same on laptop & ultrawide.
  const fit = normalizeImageFit(props.imageFit, "contain");
  const position = normalizeImagePosition(props.imagePosition, "center");
  const fillFrame = fit === "cover";
  const fitPos = `${imageFitClass(fit)} ${imagePositionClass(position)}`;
  const positionClass = imagePositionClass(position);
  const mediaVeil =
    props.mediaVeil === "none" ||
    props.mediaVeil === "light" ||
    props.mediaVeil === "medium" ||
    props.mediaVeil === "heavy"
      ? props.mediaVeil
      : "light";
  const veilClass =
    mediaVeil === "none"
      ? null
      : mediaVeil === "heavy"
        ? "absolute inset-0 bg-black/65"
        : mediaVeil === "medium"
          ? "absolute inset-0 bg-black/45"
          : "absolute inset-0 bg-black/25";

  if (variant === "fullscreen-image" && image) {
    return (
      <MediaBand
        id={id}
        kind="band"
        desktop={image}
        mobile={mobileImage}
        fit={fit}
        fitFallback="contain"
        position={props.imagePosition}
        sectionHeight={props.sectionHeight}
        href={props.imageHref}
        veil={
          veilClass ? (
            <div className={veilClass} aria-hidden />
          ) : (
            <div
              className="absolute inset-0 bg-black/40 md:bg-black/25"
              aria-hidden
            />
          )
        }
      >
        <SectionIntro
          heading={heading}
          subheading={subheading}
          titleText={titleText}
          paragraphs={paragraphs}
          align={align}
          tone="onDark"
          size="lg"
          className="mb-0"
          typography={props}
          placement="overlay"
        />
        {props.pullQuote ? (
          <blockquote className="mt-6 border-l-4 border-[var(--site-accent)] pl-4 text-left text-base text-white/90 break-words md:absolute md:bottom-[8%] md:left-1/2 md:mt-0 md:max-w-[min(90%,36rem)] md:-translate-x-1/2">
            {props.pullQuote}
          </blockquote>
        ) : null}
      </MediaBand>
    );
  }

  const pad = sectionPadProps(props.sectionHeight);

  if (variant === "text-only" || variant === "editorial-story" || variant === "manifesto") {
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          <div className={`min-w-0 ${sectionTextAlignClass(align)}`}>
            <SectionIntro
              heading={heading}
              subheading={subheading}
              titleText={titleText}
              paragraphs={paragraphs}
              align={align}
              className="mb-0"
              typography={props}
            />
            {props.pullQuote ? (
              <blockquote className="mt-6 border-l-4 border-[var(--site-accent)] pl-4 text-base text-[var(--site-secondary)] break-words sm:mt-8 sm:text-lg">
                {props.pullQuote}
              </blockquote>
            ) : null}
            {variant === "manifesto" && props.principles?.length ? (
              <ol className="mt-6 list-decimal space-y-3 pl-5 text-[var(--site-secondary)]/70 break-words sm:mt-8">
                {props.principles.map((line) => (
                  <li key={line.slice(0, 32)}>{line}</li>
                ))}
              </ol>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  // HyperUI content-with-image 1/2 grid (also fallback when fullscreen lacks media)
  const imageFrame = {
    ...splitImageFrameStyle(props.imageSize, fit),
    ...splitImageOffsetStyle(props.imageOffsetX, props.imageOffsetY),
  };
  const imageCol = image ? (
    <div className="overflow-hidden rounded" style={imageFrame}>
      <LinkedMedia href={resolvePhotoHref(props, image.id)}>
      {mobileImage ? (
        <ResponsiveSectionImage
          desktop={image}
          mobile={mobileImage}
          fit={fit}
          positionClass={positionClass}
          coverClassName="h-full w-full object-cover"
          containClassName="h-auto w-full max-h-full object-contain"
        />
      ) : (
        <MediaImage
          src={image.url}
          alt={image.alt}
          className={
            fillFrame
              ? `h-full w-full ${fitPos}`
              : `h-auto w-full max-h-full object-contain ${positionClass}`
          }
        />
      )}
      </LinkedMedia>
    </div>
  ) : (
    <div className="min-h-[220px] rounded bg-[var(--site-secondary)]/10" aria-hidden />
  );

  const textCol = (
    <div className="min-w-0">
      <SectionIntro
        heading={heading}
        subheading={subheading}
        titleText={titleText}
        paragraphs={paragraphs}
        align={align}
        className="mb-0 max-w-prose md:max-w-none"
        typography={props}
      />
    </div>
  );

  const imageFirst =
    variant === "image-left" ||
    variant === "founder-portrait" ||
    (variant === "fullscreen-image" && !image);

  return (
    <section id={id} className="bg-[var(--site-primary)]">
      <div
        className={`site-rail site-rail--wide mx-auto overflow-visible ${pad.className}`}
        style={pad.style}
      >
        <div
          className="site-split-media grid grid-cols-1 gap-6 overflow-visible md:items-center md:gap-10"
          style={splitImageGridVars(props.imageSize, imageFirst)}
        >
          {imageFirst ? (
            <>
              {imageCol}
              {textCol}
            </>
          ) : (
            <>
              {textCol}
              {imageCol}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
