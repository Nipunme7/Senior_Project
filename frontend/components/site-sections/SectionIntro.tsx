import type {
  SectionTextAlign,
  SectionTypographyProps,
} from "@/lib/types/website-config";
import {
  normalizeOffset,
  normalizeTextSizeScale,
  normalizeSiteFontId,
  overlayHeadingFontSize,
  overlaySubheadingFontSize,
  sectionHeadingFontSize,
  sectionSubheadingFontSize,
  siteFontFamily,
} from "@/lib/fonts/site-fonts";
import { CopyPlacement } from "@/components/site-sections/CopyPlacement";
import { resolveTextColorCss } from "@/lib/fonts/text-color";

export function normalizeSectionTextAlign(
  value: string | undefined | null,
  fallback: SectionTextAlign = "center",
): SectionTextAlign {
  return value === "left" || value === "center" || value === "right"
    ? value
    : fallback;
}

export function sectionTextAlignClass(align: SectionTextAlign): string {
  if (align === "left") return "mr-auto text-left";
  if (align === "right") return "ml-auto text-right";
  return "mx-auto text-center";
}

function resolveOffsetX(props: SectionTypographyProps | undefined): number {
  if (props?.textOffsetX != null) {
    return normalizeOffset(props.textOffsetX, 50);
  }
  // Do not map textAlign "left" → 12. 50 = natural column position.
  return 50;
}

/**
 * Shared section heading + optional subheading with slider placement,
 * size scales, and catalog fonts.
 */
export function SectionIntro({
  heading,
  subheading,
  titleText,
  paragraphs = [],
  align = "center",
  tone = "default",
  className = "mb-8",
  size = "md",
  typography,
  /** overlay = absolute inside a photo band; flow = normal section. */
  placement = "flow",
}: {
  heading?: string | null;
  subheading?: string | null;
  titleText?: string | null;
  paragraphs?: readonly string[];
  /** Legacy fallback when typography.textOffsetX is unset. */
  align?: SectionTextAlign;
  /** onDark = white copy over photos */
  tone?: "default" | "onDark";
  className?: string;
  /** Legacy size hint when typography.headingSize is unset. */
  size?: "md" | "lg";
  typography?: SectionTypographyProps;
  placement?: "flow" | "overlay";
}) {
  const title = heading?.trim() ?? "";
  const kicker = titleText?.trim() ?? "";
  const sub = subheading?.trim() ?? "";
  const paras = paragraphs.map((item) => item.trim()).filter(Boolean);
  if (!title && !sub && !kicker && paras.length === 0) return null;

  const offsetX = resolveOffsetX(typography);
  const offsetY = normalizeOffset(typography?.textOffsetY, 50);
  const headingScale = normalizeTextSizeScale(
    typography?.headingSize,
    size === "lg" ? 7 : 5,
  );
  const subScale = normalizeTextSizeScale(typography?.subheadingSize, 4);
  const titleScale = normalizeTextSizeScale(typography?.titleSize, 3);
  const bodyScale = normalizeTextSizeScale(typography?.bodySize, 4);
  const headingFont = normalizeSiteFontId(
    typography?.headingFont,
    "fraunces",
  );
  const subFont = normalizeSiteFontId(
    typography?.subheadingFont,
    "source-sans",
  );
  const titleFont = normalizeSiteFontId(
    typography?.titleFont,
    "source-sans",
  );

  const headingColorCss = resolveTextColorCss(typography?.headingColor);
  const subheadingColorCss = resolveTextColorCss(typography?.subheadingColor);
  const titleColorCss = resolveTextColorCss(typography?.titleColor);
  const titleTone = headingColorCss
    ? tone === "onDark"
      ? "[text-shadow:0_1px_18px_rgba(0,0,0,0.45)]"
      : ""
    : tone === "onDark"
      ? "text-white [text-shadow:0_1px_18px_rgba(0,0,0,0.45)]"
      : "text-[var(--site-secondary)]";
  const subTone = subheadingColorCss
    ? tone === "onDark"
      ? "[text-shadow:0_1px_12px_rgba(0,0,0,0.4)]"
      : ""
    : tone === "onDark"
      ? "text-white/85 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)]"
      : "text-[var(--site-secondary)]/70";

  const headingFontSize =
    placement === "overlay" || tone === "onDark"
      ? overlayHeadingFontSize(headingScale)
      : sectionHeadingFontSize(headingScale);
  const subFontSize =
    placement === "overlay" || tone === "onDark"
      ? overlaySubheadingFontSize(subScale)
      : sectionSubheadingFontSize(subScale);
  const titleFontSize =
    placement === "overlay" || tone === "onDark"
      ? overlaySubheadingFontSize(titleScale)
      : sectionSubheadingFontSize(titleScale);
  const bodyFontSize = sectionSubheadingFontSize(bodyScale);
  const sharedAlign = normalizeSectionTextAlign(
    typography?.textAlign,
    align,
  );
  const titleAlign = normalizeSectionTextAlign(
    typography?.titleAlign,
    sharedAlign,
  );
  const headingAlign = normalizeSectionTextAlign(
    typography?.headingAlign,
    sharedAlign,
  );
  const subheadingAlign = normalizeSectionTextAlign(
    typography?.subheadingAlign,
    sharedAlign,
  );
  const bodyAlign = normalizeSectionTextAlign(
    typography?.bodyAlign,
    sharedAlign,
  );
  const kickerTone = titleColorCss
    ? tone === "onDark"
      ? "[text-shadow:0_1px_12px_rgba(0,0,0,0.4)]"
      : ""
    : tone === "onDark"
      ? "text-white/80 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)]"
      : "text-[var(--site-accent)]";
  const bodyTone =
    tone === "onDark"
      ? "text-white/85 [text-shadow:0_1px_10px_rgba(0,0,0,0.35)]"
      : "text-[var(--site-secondary)]/80";

  return (
    <CopyPlacement
      overlay={placement === "overlay"}
      offsetX={offsetX}
      offsetY={offsetY}
      className={className}
    >
      {kicker ? (
        <p
          className={`mb-2 font-medium tracking-wide ${kickerTone}`}
          style={{
            fontFamily: siteFontFamily(titleFont),
            fontSize: titleFontSize,
            textAlign: titleAlign,
            ...(titleColorCss ? { color: titleColorCss } : {}),
          }}
        >
          {kicker}
        </p>
      ) : null}
      {title ? (
        <h2
          className={`font-bold leading-[1.15] tracking-tight text-balance break-words ${titleTone}`}
          style={{
            fontFamily: siteFontFamily(headingFont),
            fontSize: headingFontSize,
            textAlign: headingAlign,
            ...(headingColorCss ? { color: headingColorCss } : {}),
          }}
        >
          {title}
        </h2>
      ) : null}
      {sub ? (
        <p
          className={`whitespace-pre-line break-words text-pretty ${
            title || kicker ? "mt-3 sm:mt-4" : ""
          } ${subTone}`}
          style={{
            fontFamily: siteFontFamily(subFont),
            fontSize: subFontSize,
            textAlign: subheadingAlign,
            ...(subheadingColorCss ? { color: subheadingColorCss } : {}),
          }}
        >
          {sub}
        </p>
      ) : null}
      {paras.map((para, index) => (
        <p
          key={`${index}-${para.slice(0, 24)}`}
          className={`whitespace-pre-line break-words text-pretty ${bodyTone} ${
            title || sub || kicker || index > 0 ? "mt-3 sm:mt-4" : ""
          }`}
          style={{
            fontFamily: siteFontFamily(subFont),
            fontSize: bodyFontSize,
            textAlign: bodyAlign,
          }}
        >
          {para}
        </p>
      ))}
    </CopyPlacement>
  );
}
