/**
 * Extra on-page copy for story/about-style sections: a title line plus
 * individual paragraphs and optional catalog buttons. Shared by studio,
 * preview, and published sites.
 */

import type {
  HeroCtaStyle,
  SectionContentBlock,
  SectionTextAlign,
} from "@/lib/types/website-config";

export function paragraphsFromProps(props: {
  paragraphs?: unknown;
  body?: unknown;
  subheading?: unknown;
}): string[] {
  if (Array.isArray(props.paragraphs)) {
    return props.paragraphs
      .map((item) => String(item ?? "").trim())
      .filter(Boolean);
  }
  const body = String(props.body ?? "").trim();
  const sub = String(props.subheading ?? "").trim();
  if (!body || body === sub) return [];
  return body
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function bodyFromParagraphs(paragraphs: string[]): string {
  return paragraphs.map((item) => item.trim()).filter(Boolean).join("\n\n");
}

function normalizeAlign(value: unknown): SectionTextAlign | undefined {
  return value === "left" || value === "center" || value === "right"
    ? value
    : undefined;
}

function normalizeCtaStyle(value: unknown): HeroCtaStyle | undefined {
  return value === "ghost" || value === "solid" ? value : undefined;
}

function numberOrUndefined(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export function normalizeContentBlock(
  raw: unknown,
): SectionContentBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const kind = item.kind === "button" ? "button" : "paragraph";
  // Keep spaces while typing — trim only when deciding if a block is empty.
  const text = String(item.text ?? item.label ?? "");
  const href = String(item.href ?? "").trim();
  if (kind === "paragraph" && !text.trim()) {
    return { kind: "paragraph", text };
  }
  if (kind === "button" && !text.trim() && !href) {
    return { kind: "button", text, href: "" };
  }
  const block: SectionContentBlock = { kind, text };
  if (href) block.href = href;
  const style = normalizeCtaStyle(item.style);
  if (style) block.style = style;
  const align = normalizeAlign(item.align);
  if (align) block.align = align;
  const size = numberOrUndefined(item.size);
  if (size != null) block.size = size;
  const font = String(item.font ?? "").trim();
  if (font) block.font = font;
  const color = String(item.color ?? "").trim();
  if (color) block.color = color;
  const offsetX = numberOrUndefined(item.offsetX);
  if (offsetX != null) block.offsetX = offsetX;
  const offsetY = numberOrUndefined(item.offsetY);
  if (offsetY != null) block.offsetY = offsetY;
  return block;
}

export function contentBlocksFromProps(props: {
  contentBlocks?: unknown;
  paragraphs?: unknown;
  body?: unknown;
  subheading?: unknown;
}): SectionContentBlock[] {
  if (Array.isArray(props.contentBlocks) && props.contentBlocks.length > 0) {
    const blocks = props.contentBlocks
      .map(normalizeContentBlock)
      .filter((item): item is SectionContentBlock => item != null);
    const hasCopy = blocks.some((block) =>
      block.kind === "button"
        ? Boolean(block.text?.trim() || block.href?.trim())
        : Boolean(block.text?.trim()),
    );
    if (hasCopy) return blocks;
  }
  return paragraphsFromProps(props).map((text) => ({
    kind: "paragraph" as const,
    text,
  }));
}

function normCopy(value: string | undefined): string {
  return String(value ?? "").trim().toLowerCase();
}

/** Drop extra blocks that reprint the title / heading / subheading. */
export function blocksWithoutIntroDuplicates(
  blocks: readonly SectionContentBlock[],
  intro: {
    heading?: string;
    subheading?: string;
    titleText?: string;
  },
): SectionContentBlock[] {
  const skip = new Set(
    [intro.heading, intro.subheading, intro.titleText]
      .map(normCopy)
      .filter(Boolean),
  );
  return blocks.filter((block) => {
    if (block.kind === "button") {
      return Boolean(block.text?.trim() || block.href?.trim());
    }
    const text = normCopy(block.text);
    if (!text) return false;
    return !skip.has(text);
  });
}

export function paragraphsFromBlocks(
  blocks: readonly SectionContentBlock[],
): string[] {
  return blocks
    .filter((block) => block.kind !== "button")
    .map((block) => String(block.text ?? "").trim())
    .filter(Boolean);
}

export function patchContentBlocks(
  blocks: SectionContentBlock[],
): Record<string, unknown> {
  const paragraphs = paragraphsFromBlocks(blocks);
  return {
    contentBlocks: blocks,
    paragraphs,
    body: bodyFromParagraphs(paragraphs),
  };
}
