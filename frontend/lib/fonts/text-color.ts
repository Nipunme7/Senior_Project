/**
 * Owner text colors — brand tokens or a hex. Stored on section props;
 * CSS variables keep brand picks in sync with the site theme.
 */

export const TEXT_COLOR_TOKENS = [
  "auto",
  "ink",
  "accent",
  "primary",
  "white",
  "muted",
] as const;

export type TextColorToken = (typeof TEXT_COLOR_TOKENS)[number];

export type TextColorValue = TextColorToken | string;

const HEX_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export function isHexTextColor(value: string): boolean {
  return HEX_RE.test(value.trim());
}

/** Normalize to a token, hex, or auto. */
export function normalizeTextColor(
  value: string | undefined | null,
  fallback: TextColorValue = "auto",
): TextColorValue {
  if (value == null || value === "") return fallback;
  const trimmed = value.trim();
  if ((TEXT_COLOR_TOKENS as readonly string[]).includes(trimmed)) {
    return trimmed as TextColorToken;
  }
  if (isHexTextColor(trimmed)) return trimmed.toUpperCase();
  return fallback;
}

/**
 * CSS color for inline styles. `auto` / unset → undefined so the section
 * keeps its default tone classes (ink on light, white on photos).
 */
export function resolveTextColorCss(
  value: string | undefined | null,
): string | undefined {
  const normalized = normalizeTextColor(value, "auto");
  switch (normalized) {
    case "auto":
      return undefined;
    case "ink":
      return "var(--site-secondary)";
    case "accent":
      return "var(--site-accent)";
    case "primary":
      return "var(--site-primary)";
    case "white":
      return "#ffffff";
    case "muted":
      return "color-mix(in srgb, var(--site-secondary) 72%, transparent)";
    default:
      return isHexTextColor(normalized) ? normalized : undefined;
  }
}

/** Inline paint for catalog buttons. `auto` leaves the default classes. */
export function catalogButtonPaintStyle(input: {
  color?: string | null;
  background?: string | null;
}): {
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
} {
  const color = resolveTextColorCss(input.color);
  const background = resolveTextColorCss(input.background);
  const style: {
    color?: string;
    backgroundColor?: string;
    borderColor?: string;
  } = {};
  if (color) style.color = color;
  if (background) {
    style.backgroundColor = background;
    style.borderColor = background;
  }
  return style;
}

export function textColorLabel(value: string | undefined | null): string {
  const normalized = normalizeTextColor(value, "auto");
  switch (normalized) {
    case "auto":
      return "Auto";
    case "ink":
      return "Ink";
    case "accent":
      return "Accent";
    case "primary":
      return "Background";
    case "white":
      return "White";
    case "muted":
      return "Muted";
    default:
      return normalized;
  }
}

/** Preview swatch for the picker trigger. */
export function textColorSwatch(
  value: string | undefined | null,
  theme: { primary: string; secondary: string; accent: string },
  /** When auto, show what the band usually uses. */
  autoPreview: "ink" | "white" = "ink",
): string {
  const normalized = normalizeTextColor(value, "auto");
  if (normalized === "auto") {
    return autoPreview === "white" ? "#ffffff" : theme.secondary;
  }
  if (normalized === "ink") return theme.secondary;
  if (normalized === "accent") return theme.accent;
  if (normalized === "primary") return theme.primary;
  if (normalized === "white") return "#ffffff";
  if (normalized === "muted") return theme.secondary;
  if (isHexTextColor(normalized)) return normalized;
  return theme.secondary;
}
