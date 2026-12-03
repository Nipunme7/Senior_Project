/**
 * Extra on-page copy for story/about-style sections: a title line plus
 * individual paragraphs. Shared by studio, preview, and published sites.
 */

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
