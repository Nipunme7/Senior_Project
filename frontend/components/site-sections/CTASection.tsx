import type { CtaSectionConfig } from "@/lib/types/website-config";
import { firstImage } from "@/lib/media";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import {
  ctaAlignClass,
  mitBtnPrimary,
  sectionPadProps,
} from "@/components/site-sections/mit-ui";
import { catalogButtonSizeStyle } from "@/lib/fonts/site-fonts";
import { catalogButtonPaintStyle } from "@/lib/fonts/text-color";
import {
  SectionIntro,
  normalizeSectionTextAlign,
  sectionTextAlignClass,
} from "@/components/site-sections/SectionIntro";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";

/**
 * Ported from HyperUI marketing CTAs (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/ctas
 */

export function CTASection({
  id,
  variant,
  props,
  media,
  mobileMedia = [],
}: SectionComponentProps<CtaSectionConfig>) {
  const ctaHref = props.ctaHref ?? "#contact_01";
  const image = firstImage(media);
  const mobileImage = firstImage(mobileMedia) ?? undefined;
  const heading = props.heading;
  const subheading = (props.subheading ?? props.body ?? "").trim();
  const align = normalizeSectionTextAlign(
    props.textAlign,
    variant === "simple" ? "center" : "left",
  );
  const pad = sectionPadProps(props.sectionHeight);
  const buttonSize = {
    ...catalogButtonSizeStyle(props.ctaSize, 5),
    ...catalogButtonPaintStyle({
      color: props.ctaColor,
      background: props.ctaBackgroundColor,
    }),
  };

  // HyperUI colored block with image (ctas/4)
  if (variant === "image-background" || (variant === "banner" && image)) {
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          <div className="grid overflow-hidden rounded-2xl md:grid-cols-2">
            <div className="flex min-w-0 items-center bg-[var(--site-accent)] p-6 text-[var(--site-primary)] sm:p-8 md:p-12 lg:p-16">
              <div className={`w-full max-w-md ${sectionTextAlignClass(align)}`}>
                <SectionIntro
                  heading={heading}
                  subheading={subheading}
                  align={align}
                  className="mb-0 [&_h2]:text-[var(--site-primary)] [&_p]:text-[var(--site-primary)]/90"
                  typography={props}
                />
                {props.ctaLabel ? (
                  <div className={`mt-6 flex sm:mt-8 ${ctaAlignClass(align)}`}>
                    <a
                      href={ctaHref}
                      className="inline-flex max-w-full items-center justify-center rounded-lg bg-[var(--site-primary)] text-center font-medium text-[var(--site-secondary)] transition hover:opacity-90"
                      style={buttonSize}
                    >
                      {props.ctaLabel}
                    </a>
                  </div>
                ) : null}
              </div>
            </div>
            <div className="min-w-0 bg-[var(--site-secondary)]/10">
              {image ? (
                <ResponsiveSectionImage
                  desktop={image}
                  mobile={mobileImage}
                  fit="contain"
                  positionClass="object-center"
                  containClassName="h-auto w-full object-contain md:h-full md:object-cover"
                />
              ) : null}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // HyperUI split CTA without image / simple centered
  if (variant === "banner") {
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          <div className="rounded-2xl border border-[var(--site-secondary)]/15 bg-[color-mix(in_srgb,var(--site-secondary)_5%,transparent)] px-5 py-8 sm:px-10 sm:py-12 md:flex md:items-center md:justify-between md:gap-8">
            <div className="min-w-0 max-w-xl">
              <SectionIntro
                heading={heading}
                subheading={subheading}
                align={align}
                className="mb-0"
                typography={props}
              />
            </div>
            {props.ctaLabel ? (
              <div className={`mt-6 flex shrink-0 md:mt-0 ${ctaAlignClass(align)}`}>
                <a href={ctaHref} className={mitBtnPrimary} style={buttonSize}>
                  {props.ctaLabel}
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id={id} className="bg-[var(--site-primary)]">
      <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
        <SectionIntro
          heading={heading}
          subheading={subheading}
          align={align}
          className="mb-0"
          typography={props}
        />
        {props.ctaLabel ? (
          <div className={`mt-6 flex sm:mt-8 ${ctaAlignClass(align)}`}>
            <a href={ctaHref} className={mitBtnPrimary} style={buttonSize}>
              {props.ctaLabel}
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}
