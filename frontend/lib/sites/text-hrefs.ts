/** Optional per-field hyperlinks. Empty string removes the key. */

export type TextHrefs = Record<string, string>;

export interface InlineCopyPart {
  text: string;
  href?: string;
  italic?: boolean;
  underline?: boolean;
}

export type InlineLinkPart = InlineCopyPart;

export function normalizeOwnerHref(value: string | undefined | null): string {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(trimmed)) return trimmed;
  if (/^\/[a-z0-9/_-]*$/i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function readTextHref(
  hrefs: TextHrefs | undefined,
  key: string,
): string {
  return String(hrefs?.[key] ?? "").trim();
}

export function patchTextHrefs(
  hrefs: TextHrefs | undefined,
  key: string,
  href: string,
): TextHrefs | undefined {
  const next: TextHrefs = { ...(hrefs ?? {}) };
  const normalized = normalizeOwnerHref(href);
  if (normalized) next[key] = normalized;
  else delete next[key];
  return Object.keys(next).length > 0 ? next : undefined;
}

/** Split owner copy into links, italics, and underlines. Not HTML. */
export function parseInlineLinks(value: string): InlineCopyPart[] {
  const source = String(value ?? "");
  if (!source) return [];
  return mergeInlineRuns(scanInline(source, 0, source.length));
}

function scanInline(source: string, from: number, to: number): InlineCopyPart[] {
  const parts: InlineCopyPart[] = [];
  let i = from;
  while (i < to) {
    const slice = source.slice(i, to);
    const link = slice.match(/^\[([^\]]+)\]\(([^)\s]+)\)/);
    if (link) {
      const href = normalizeOwnerHref(link[2]);
      const inner = scanInline(link[1], 0, link[1].length);
      const runs = inner.length ? inner : [{ text: link[1] }];
      for (const part of runs) {
        parts.push(href ? { ...part, href } : part);
      }
      i += link[0].length;
      continue;
    }
    if (slice.startsWith("__")) {
      const close = source.indexOf("__", i + 2);
      if (close !== -1 && close < to && close > i + 2) {
        const inner = scanInline(source, i + 2, close);
        const runs = inner.length
          ? inner
          : [{ text: source.slice(i + 2, close) }];
        for (const part of runs) {
          parts.push({ ...part, underline: true });
        }
        i = close + 2;
        continue;
      }
    }
    if (slice.startsWith("*") && !slice.startsWith("**")) {
      const close = source.indexOf("*", i + 1);
      if (close !== -1 && close < to && close > i + 1) {
        const inner = scanInline(source, i + 1, close);
        const runs = inner.length
          ? inner
          : [{ text: source.slice(i + 1, close) }];
        for (const part of runs) {
          parts.push({ ...part, italic: true });
        }
        i = close + 1;
        continue;
      }
    }
    const next = nextInlineMark(source, i + 1, to);
    parts.push({ text: source.slice(i, next) });
    i = next;
  }
  return parts;
}

function nextInlineMark(source: string, from: number, to: number): number {
  for (let i = from; i < to; i += 1) {
    if (source[i] === "[" || source[i] === "*") return i;
    if (source[i] === "_" && source[i + 1] === "_") return i;
  }
  return to;
}

function mergeInlineRuns(parts: InlineCopyPart[]): InlineCopyPart[] {
  const out: InlineCopyPart[] = [];
  for (const part of parts) {
    if (!part.text) continue;
    const last = out[out.length - 1];
    if (
      last &&
      last.href === part.href &&
      last.italic === part.italic &&
      last.underline === part.underline
    ) {
      last.text += part.text;
    } else {
      out.push({ ...part });
    }
  }
  return out.length ? out : parts;
}

function selectionRange(
  value: string,
  start: number,
  end: number,
): { from: number; to: number; selected: string } | null {
  let from = Math.max(0, Math.min(start, end, value.length));
  let to = Math.max(0, Math.max(start, end, from));
  const raw = value.slice(from, to);
  const lead = raw.match(/^\s*/)?.[0].length ?? 0;
  const tail = raw.match(/\s*$/)?.[0].length ?? 0;
  from += lead;
  to -= tail;
  if (to <= from) return null;
  return { from, to, selected: value.slice(from, to) };
}

export function wrapSelectionWithLink(
  value: string,
  start: number,
  end: number,
  href: string,
): string {
  const safe = normalizeOwnerHref(href);
  if (!safe) return value;
  const range = selectionRange(value, start, end);
  if (!range) return value;
  const { from, to, selected } = range;
  const already = /^\[.*\]\(.*\)$/.test(selected);
  const wrapped = already
    ? selected.replace(/\]\([^)]*\)$/, `](${safe})`)
    : `[${selected}](${safe})`;
  return `${value.slice(0, from)}${wrapped}${value.slice(to)}`;
}

export function wrapSelectionWithMark(
  value: string,
  start: number,
  end: number,
  mark: "italic" | "underline",
): string {
  const range = selectionRange(value, start, end);
  if (!range) return value;
  const { from, to, selected } = range;
  const open = mark === "italic" ? "*" : "__";
  const close = open;
  const before = value.slice(Math.max(0, from - open.length), from);
  const after = value.slice(to, to + close.length);
  if (before === open && after === close) {
    return (
      value.slice(0, from - open.length) + selected + value.slice(to + close.length)
    );
  }
  if (
    selected.startsWith(open) &&
    selected.endsWith(close) &&
    selected.length > open.length + close.length
  ) {
    return (
      value.slice(0, from) +
      selected.slice(open.length, selected.length - close.length) +
      value.slice(to)
    );
  }
  return `${value.slice(0, from)}${open}${selected}${close}${value.slice(to)}`;
}

export function resolvePhotoHref(
  props: {
    imageHref?: string;
    mediaHrefs?: Record<string, string>;
  },
  mediaId?: string,
): string {
  if (mediaId) {
    const per = normalizeOwnerHref(props.mediaHrefs?.[mediaId]);
    if (per) return per;
  }
  return normalizeOwnerHref(props.imageHref);
}
