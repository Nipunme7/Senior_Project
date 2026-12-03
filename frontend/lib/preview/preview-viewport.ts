/**
 * Fixed logical viewports for owner preview iframes.
 * Breakpoints / vw / cqw inside the frame respond to these sizes —
 * not the outer builder window — so preview matches published.
 */

export type PreviewDeviceId = "desktop" | "laptop" | "tablet" | "mobile";

export interface PreviewViewport {
  id: PreviewDeviceId;
  label: string;
  width: number;
  height: number;
}

export const PREVIEW_VIEWPORTS: readonly PreviewViewport[] = [
  { id: "desktop", label: "Desktop", width: 1440, height: 900 },
  { id: "laptop", label: "Laptop", width: 1280, height: 800 },
  { id: "tablet", label: "Tablet", width: 768, height: 1024 },
  { id: "mobile", label: "Mobile", width: 390, height: 844 },
] as const;

export function previewViewportById(
  id: PreviewDeviceId | string | null | undefined,
): PreviewViewport {
  const found = PREVIEW_VIEWPORTS.find((item) => item.id === id);
  return found ?? PREVIEW_VIEWPORTS[0]!;
}
