import type {
  HeroCtaStyle,
  HeroSectionConfig,
  HeroTextAlign,
  MediaAsset,
  SectionContentBlock,
} from "@/lib/types/website-config";
import { firstImage, firstVideo, phoneBandVisual } from "@/lib/media";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import {
  ctaRowClasses,
  heroButtonClass,
  sectionPadStyle,
} from "@/components/site-sections/mit-ui";
import {
  imageFitClass,
  imagePositionClass,
  normalizeImageFit,
  normalizeImagePosition,
} from "@/lib/media/image-fit";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";
import { MediaBand } from "@/components/site-sections/MediaBand";
import {
  catalogButtonSizeStyle,
  fontIdFromLegacyStyle,
  normalizeOffset,
  normalizeTextSizeScale,
  normalizeSiteFontId,
  overlayHeadingFontSize,
  overlaySubheadingFontSize,
  siteFontFamily,
} from "@/lib/fonts/site-fonts";
import { CopyPlacement } from "@/components/site-sections/CopyPlacement";
import {
  SectionContentBlocks,
  normalizeSectionTextAlign,
} from "@/components/site-sections/SectionIntro";
import {
  blocksWithoutIntroDuplicates,
  contentBlocksFromProps,
} from "@/lib/sites/section-copy";
import {
  catalogButtonPaintStyle,
  resolveTextColorCss,
} from "@/lib/fonts/text-color";
import { LinkedMedia, RichCopy } from "@/components/site-sections/LinkedText";

/**
 * Ported from HyperUI marketing banners (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/banners
 * + ctas/1 (split with image)
 */

function uniqueImages(media: MediaAsset[]): MediaAsset[] {
  const seen = new Set<string>();
  const out: MediaAsset[] = [];
  for (const asset of media) {
    if (asset.type !== "image") continue;
    if (seen.has(asset.url)) continue;
    seen.add(asset.url);
    out.push(asset);
  }
  return out;
}

function normalizeCtaStyle(value: string | undefined, fallback: HeroCtaStyle): HeroCtaStyle {
  return value === "ghost" || value === "solid" ? value : fallback;
}

function normalizeAlign(
  value: string | undefined | null,
  fallback: HeroTextAlign,
): HeroTextAlign {
  return value === "left" || value === "center" || value === "right"
    ? value
    : fallback;
}

type SideInset = "none" | "sm" | "md" | "lg" | "xl";

/** Horizontal breathing room — smaller on real mobile viewports, grows at sm+. */
function sideInsetClass(inset: SideInset): string {
  switch (inset) {
    case "none":
      return "px-3 sm:px-0";
    case "sm":
      return "px-4 sm:px-5";
    case "md":
      return "px-5 sm:px-8 lg:px-12";
    case "lg":
      return "px-5 sm:px-10 lg:px-16 xl:px-20";
    case "xl":
      return "px-5 sm:px-12 lg:px-20 xl:px-28";
  }
}

/** Top / bottom padding for non-media / split heroes. */
function verticalInsetPlainClass(inset: SideInset): string {
  switch (inset) {
    case "none":
      return "py-6 sm:py-8";
    case "sm":
      return "py-8 sm:py-12";
    case "md":
      return "py-10 sm:py-16 lg:py-24";
    case "lg":
      return "py-12 sm:py-24 lg:py-36";
    case "xl":
      return "py-16 sm:py-32 lg:py-48";
  }
}

function HyperUiBannerCopy({
  headline,
  subheadline,
  eyebrow,
  ctaLabel,
  ctaHref,
  ctaStyle,
  secondaryCtaLabel,
  secondaryCtaHref,
  secondaryCtaStyle,
  align,
  offsetX,
  offsetY,
  headingScale,
  subheadingScale,
  headingFont,
  subheadingFont,
  headingColor,
  subheadingColor,
  headingTextAlign,
  subheadingTextAlign,
  extraBlocks = [],
  onMedia = false,
  ctaSize,
  secondaryCtaSize,
  ctaColor,
  ctaBackgroundColor,
  secondaryCtaColor,
  secondaryCtaBackgroundColor,
}: {
  headline: string;
  subheadline?: string;
  eyebrow?: string;
  ctaLabel?: string;
  ctaHref?: string;
  ctaStyle: HeroCtaStyle;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  secondaryCtaStyle: HeroCtaStyle;
  align: HeroTextAlign;
  offsetX: number;
  offsetY: number;
  headingScale: number;
  subheadingScale: number;
  headingFont: string;
  subheadingFont: string;
  headingColor?: string;
  subheadingColor?: string;
  headingTextAlign: HeroTextAlign;
  subheadingTextAlign: HeroTextAlign;
  extraBlocks?: readonly SectionContentBlock[];
  /** White / outline styles when sitting on a photo. */
  onMedia?: boolean;
  ctaSize?: number;
  secondaryCtaSize?: number;
  ctaColor?: string;
  ctaBackgroundColor?: string;
  secondaryCtaColor?: string;
  secondaryCtaBackgroundColor?: string;
}) {
  const showPrimary = Boolean(ctaLabel && ctaHref);
  const showSecondary = Boolean(secondaryCtaLabel && secondaryCtaHref);
  const extras = blocksWithoutIntroDuplicates(extraBlocks, {
    heading: headline,
    subheading: subheadline,
    titleText: eyebrow,
  });
  const textAlign = headingTextAlign;
  const headingColorCss = resolveTextColorCss(headingColor);
  const subheadingColorCss = resolveTextColorCss(subheadingColor);
  const headingFontSize = overlayHeadingFontSize(headingScale);
  const subheadingFontSize = overlaySubheadingFontSize(subheadingScale);
  const titleTone = headingColorCss
    ? onMedia
      ? "[text-shadow:0_1px_18px_rgba(0,0,0,0.45)]"
      : ""
    : onMedia
      ? "text-white [text-shadow:0_1px_18px_rgba(0,0,0,0.45)]"
      : "text-[var(--site-secondary)]";
  const subTone = subheadingColorCss
    ? onMedia
      ? "[text-shadow:0_1px_12px_rgba(0,0,0,0.4)]"
      : ""
    : onMedia
      ? "text-white/85 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)]"
      : "text-[var(--site-secondary)]/70";

  return (
    <CopyPlacement overlay={onMedia} offsetX={offsetX} offsetY={offsetY}>
      {eyebrow ? (
        <p
          className={`mb-2 text-xs font-medium uppercase tracking-wide sm:mb-3 sm:text-sm ${onMedia ? "text-white/80" : "text-[var(--site-accent)]"
            }`}
          style={{ textAlign }}
        >
          <RichCopy text={eyebrow} />
        </p>
      ) : null}
      <h1
        className={`font-semibold leading-[1.12] tracking-tight text-balance break-words ${titleTone}`}
        style={{
          fontFamily: siteFontFamily(headingFont),
          fontSize: headingFontSize,
          textAlign,
          ...(headingColorCss ? { color: headingColorCss } : {}),
        }}
      >
        <RichCopy text={headline} />
      </h1>
      {subheadline ? (
        <p
          className={`mt-2.5 break-words text-pretty sm:mt-4 ${subTone}`}
          style={{
            fontFamily: siteFontFamily(subheadingFont),
            fontSize: subheadingFontSize,
            textAlign: subheadingTextAlign,
            ...(subheadingColorCss ? { color: subheadingColorCss } : {}),
          }}
        >
          <RichCopy text={subheadline} />
        </p>
      ) : null}
      {showPrimary || showSecondary ? (
        <div
          className={`mt-5 w-full sm:mt-6 ${ctaRowClasses(align)}`}
          data-hero-cta-row=""
        >
          {showPrimary ? (
            <a
              className={heroButtonClass(ctaStyle, {
                onMedia,
                tone: "primary",
              })}
              href={ctaHref}
              style={{
                ...catalogButtonSizeStyle(ctaSize, 5),
                ...catalogButtonPaintStyle({
                  color: ctaColor,
                  background: ctaBackgroundColor,
                }),
              }}
            >
              {ctaLabel}
            </a>
          ) : null}
          {showSecondary ? (
            <a
              className={heroButtonClass(secondaryCtaStyle, {
                onMedia,
                tone: "secondary",
              })}
              href={secondaryCtaHref}
              style={{
                ...catalogButtonSizeStyle(secondaryCtaSize, ctaSize ?? 5),
                ...catalogButtonPaintStyle({
                  color: secondaryCtaColor,
                  background: secondaryCtaBackgroundColor,
                }),
              }}
            >
              {secondaryCtaLabel}
            </a>
          ) : null}
        </div>
      ) : null}
      {extras.length ? (
        <SectionContentBlocks
          blocks={extras}
          defaultAlign={normalizeSectionTextAlign(headingTextAlign, align)}
          defaultSize={subheadingScale}
          defaultFont={subheadingFont}
          tone={onMedia ? "onDark" : "default"}
          onMedia={onMedia}
          spaced
        />
      ) : null}
    </CopyPlacement>
  );
}

export function HeroSection({
  id,
  variant,
  props,
  media,
  mobileMedia = [],
}: SectionComponentProps<HeroSectionConfig>) {
  const image = firstImage(media);
  const mobileImage = firstImage(mobileMedia) ?? undefined;
  const images = uniqueImages(media);
  const video = firstVideo(media);
  const phoneVisual = phoneBandVisual(media, mobileMedia);
  const ctaHref = props.ctaLabel ? (props.ctaHref ?? "#contact_01") : undefined;
  const ctaStyle = normalizeCtaStyle(props.ctaStyle, "solid");
  // Default Learn More stays unless owner clears the label. Default solid so
  // photo heroes don't swallow a transparent chip.
  const secondaryCtaLabel = String(props.secondaryCtaLabel ?? "").trim() || undefined;
  const secondaryCtaHref = secondaryCtaLabel
    ? String(props.secondaryCtaHref ?? "").trim() || "#about_01"
    : undefined;
  const secondaryCtaStyle = normalizeCtaStyle(props.secondaryCtaStyle, "solid");
  const isSplit = variant === "split-left" || variant === "split-right";

  const fallbackAlign: HeroTextAlign =
    isSplit ||
      variant === "editorial-offset" ||
      variant === "editorial-oversized"
      ? "left"
      : "center";
  const offsetX = normalizeOffset(props.textOffsetX, 50);
  const offsetY = normalizeOffset(props.textOffsetY, 50);
  const defaultAlign = normalizeAlign(props.textAlign, fallbackAlign);
  const headingTextAlign = normalizeAlign(props.headingAlign, defaultAlign);
  const subheadingTextAlign = normalizeAlign(
    props.subheadingAlign,
    defaultAlign,
  );
  const headingScale = normalizeTextSizeScale(
    props.headingSize ?? props.headlineSize,
    5,
  );
  const subheadingScale = normalizeTextSizeScale(props.subheadingSize, 4);
  const headingFont = normalizeSiteFontId(
    props.headingFont ??
    fontIdFromLegacyStyle(
      typeof props.headlineStyle === "string" ? props.headlineStyle : null,
    ),
    "fraunces",
  );
  const subheadingFont = normalizeSiteFontId(
    props.subheadingFont ??
    fontIdFromLegacyStyle(
      typeof props.subheadlineStyle === "string"
        ? props.subheadlineStyle
        : null,
    ),
    "source-sans",
  );

  // Fixed breathing room — owners move copy with Left↔Right / Up↔Down sliders.
  const insetPad = sideInsetClass("md");
  const verticalPlain = verticalInsetPlainClass("md");
  const heightStyle =
    props.sectionHeight != null
      ? sectionPadStyle(props.sectionHeight)
      : undefined;
  const heightClass = heightStyle ? "" : verticalPlain;
  // Off by default — the theme-color wash was bleaching full-bleed photos.
  const showBottomFade = props.bottomFade === "soft";
  // Default contain — full photo, % width (same on laptop & big desktop).
  const imageFit = normalizeImageFit(props.imageFit, "contain");
  const imagePosition = normalizeImagePosition(props.imagePosition, "center");
  const positionClass = imagePositionClass(imagePosition);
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

  const copyProps = {
    headline: props.headline,
    subheadline: props.subheadline,
    eyebrow: props.eyebrow,
    ctaLabel: props.ctaLabel,
    ctaHref,
    ctaStyle,
    secondaryCtaLabel,
    secondaryCtaHref,
    secondaryCtaStyle,
    align: defaultAlign,
    headingTextAlign,
    subheadingTextAlign,
    offsetX,
    offsetY,
    headingScale,
    subheadingScale,
    headingFont,
    subheadingFont,
    headingColor: props.headingColor,
    subheadingColor: props.subheadingColor,
    extraBlocks: contentBlocksFromProps(props),
    ctaSize: props.ctaSize,
    secondaryCtaSize: props.secondaryCtaSize,
    ctaColor: props.ctaColor,
    ctaBackgroundColor: props.ctaBackgroundColor,
    secondaryCtaColor: props.secondaryCtaColor,
    secondaryCtaBackgroundColor: props.secondaryCtaBackgroundColor,
  };

  // HyperUI CTA split-with-image / banner left+right
  if (isSplit) {
    const imageCol = (
      <div className="overflow-hidden rounded-2xl">
        {image ? (
          <LinkedMedia href={props.imageHref}>
          <ResponsiveSectionImage
            desktop={image}
            mobile={mobileImage}
            fit={imageFit}
            positionClass={positionClass}
            coverClassName={`aspect-[4/3] w-full ${imageFitClass(imageFit)}`}
            containClassName={`h-auto w-full object-contain`}
          />
          </LinkedMedia>
        ) : (
          <div className="aspect-[4/3] w-full bg-[var(--site-secondary)]/10" aria-hidden />
        )}
      </div>
    );
    const copy = <HyperUiBannerCopy {...copyProps} />;
    return (
      <section
        id={id}
        className={`site-rail mx-auto bg-[var(--site-primary)] ${heightClass} ${insetPad}`}
        style={heightStyle}
      >
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {variant === "split-left" ? (
            <>
              {copy}
              {imageCol}
            </>
          ) : (
            <>
              {imageCol}
              {copy}
            </>
          )}
        </div>
      </section>
    );
  }

  // Same photo-band overlay as Full photo so copy never collapses to a
  // one-letter column while the clip buffers (or if it fails to paint).
  if (variant === "video-background" && video) {
    return (
      <MediaBand
        id={id}
        kind="hero"
        desktop={video}
        mobile={phoneVisual}
        poster={image}
        fit="cover"
        position={imagePosition}
        sectionHeight={props.sectionHeight}
        href={props.imageHref}
        veil={
          <>
            {veilClass ? (
              <div className={veilClass} aria-hidden />
            ) : (
              <div
                className="absolute inset-0 bg-black/40 md:bg-black/25"
                aria-hidden
              />
            )}
            {showBottomFade ? (
              <div className="site-hero-bleed-fade" aria-hidden />
            ) : null}
          </>
        }
      >
        <HyperUiBannerCopy {...copyProps} onMedia />
      </MediaBand>
    );
  }

  if (
    (variant === "fullscreen-image" ||
      variant === "luxury-centered" ||
      variant === "centered" ||
      variant === "photo-triptych" ||
      variant === "video-background") &&
    (image || images.length > 0)
  ) {
    const bg = image ?? images[0];

    return (
      <MediaBand
        id={id}
        kind="hero"
        desktop={bg}
        mobile={phoneVisual}
        fit={imageFit}
        fitFallback="contain"
        position={imagePosition}
        sectionHeight={props.sectionHeight}
        href={props.imageHref}
        veil={
          <>
            {veilClass ? (
              <div className={veilClass} aria-hidden />
            ) : (
              <div
                className="absolute inset-0 bg-black/40 md:bg-black/25"
                aria-hidden
              />
            )}
            {showBottomFade ? (
              <div className="site-hero-bleed-fade" aria-hidden />
            ) : null}
          </>
        }
      >
        <HyperUiBannerCopy {...copyProps} onMedia />
      </MediaBand>
    );
  }

  return (
    <section
      id={id}
      className="bg-[var(--site-primary)] lg:grid lg:min-h-[var(--site-screen-min,100vh)] lg:place-content-center"
    >
      <div
        className={`site-rail mx-auto w-full ${heightClass} ${insetPad}`}
        style={heightStyle}
      >
        <HyperUiBannerCopy {...copyProps} />
      </div>
    </section>
  );
}
