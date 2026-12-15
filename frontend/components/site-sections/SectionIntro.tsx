import type {
  SectionContentBlock,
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
  blockOffsetStyle,
  catalogButtonSizeStyle,
} from "@/lib/fonts/site-fonts";
import { CopyPlacement } from "@/components/site-sections/CopyPlacement";
import {
  catalogButtonPaintStyle,
  resolveTextColorCss,
} from "@/lib/fonts/text-color";
import { heroButtonClass } from "@/components/site-sections/mit-ui";
import {
  blocksWithoutIntroDuplicates,
  contentBlocksFromProps,
} from "@/lib/sites/section-copy";
import { RichCopy } from "@/components/site-sections/LinkedText";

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
  /**
   * Skip the outer CopyPlacement wrapper when a parent already placed
   * this intro (e.g. Visit/contact moving as one block).
   */
  nested = false,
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
  nested?: boolean;
}) {
  const title = heading?.trim() ?? "";
  const kicker = titleText?.trim() ?? "";
  const sub = subheading?.trim() ?? "";
  const blocks = blocksWithoutIntroDuplicates(
    contentBlocksFromProps({
      contentBlocks: typography?.contentBlocks,
      paragraphs: paragraphs.length ? [...paragraphs] : undefined,
    }),
    { heading: title, subheading: sub, titleText: kicker },
  );
  const hasBlocks = blocks.some((block) =>
    block.kind === "button"
      ? Boolean(block.text?.trim() || block.href?.trim())
      : Boolean(block.text?.trim()),
  );
  if (!title && !sub && !kicker && !hasBlocks) return null;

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

  const inner = (
    <>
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
          <RichCopy text={kicker} />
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
          <RichCopy text={title} />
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
          <RichCopy text={sub} />
        </p>
      ) : null}
      {hasBlocks ? (
        <SectionContentBlocks
          blocks={blocks}
          defaultAlign={bodyAlign}
          defaultSize={bodyScale}
          defaultFont={subFont}
          tone={tone}
          onMedia={placement === "overlay" || tone === "onDark"}
          spaced={Boolean(title || sub || kicker)}
        />
      ) : null}
    </>
  );

  if (nested) {
    return <div className={className}>{inner}</div>;
  }

  return (
    <CopyPlacement
      overlay={placement === "overlay"}
      offsetX={offsetX}
      offsetY={offsetY}
      className={className}
    >
      {inner}
    </CopyPlacement>
  );
}

export function SectionContentBlocks({
  blocks,
  defaultAlign,
  defaultSize,
  defaultFont,
  tone = "default",
  onMedia = false,
  spaced = false,
}: {
  blocks: readonly SectionContentBlock[];
  defaultAlign: SectionTextAlign;
  defaultSize: number;
  defaultFont: string;
  tone?: "default" | "onDark";
  onMedia?: boolean;
  spaced?: boolean;
}) {
  const bodyTone =
    tone === "onDark"
      ? "text-white/85 [text-shadow:0_1px_10px_rgba(0,0,0,0.35)]"
      : "text-[var(--site-secondary)]/80";

  return (
    <>
      {blocks.map((block, index) => {
        const align = normalizeSectionTextAlign(block.align, defaultAlign);
        const size = normalizeTextSizeScale(block.size, defaultSize);
        const font = normalizeSiteFontId(block.font, defaultFont);
        const colorCss = resolveTextColorCss(block.color);
        const extraOffset =
          block.offsetX != null || block.offsetY != null
            ? blockOffsetStyle(block.offsetX ?? 50, block.offsetY ?? 50, {
                overlay: onMedia,
              })
            : undefined;
        const gap = spaced || index > 0 ? "mt-3 sm:mt-4" : "";
        const text = String(block.text ?? "").trim();
        if (block.kind === "button") {
          if (!text) return null;
          const href = String(block.href ?? "").trim() || "#";
          const style = block.style === "ghost" ? "ghost" : "solid";
          return (
            <div
              key={`btn-${index}-${text.slice(0, 16)}`}
              className={`${gap} w-full`}
              style={{
                ...extraOffset,
                textAlign: align,
              }}
            >
              <a
                href={href}
                className={heroButtonClass(style, {
                  onMedia,
                  tone: "primary",
                })}
                style={{
                  fontFamily: siteFontFamily(font),
                  ...catalogButtonSizeStyle(size, defaultSize),
                  ...catalogButtonPaintStyle({
                    color: block.color,
                    background: block.backgroundColor,
                  }),
                }}
              >
                {text}
              </a>
            </div>
          );
        }
        if (!text) return null;
        return (
          <p
            key={`p-${index}-${text.slice(0, 24)}`}
            className={`whitespace-pre-line break-words text-pretty ${bodyTone} ${gap}`}
            style={{
              fontFamily: siteFontFamily(font),
              fontSize: sectionSubheadingFontSize(size),
              textAlign: align,
              ...(colorCss ? { color: colorCss } : {}),
              ...extraOffset,
            }}
          >
          <RichCopy text={text} />
        </p>
        );
      })}
    </>
  );
}
