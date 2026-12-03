import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";
import {
  PREVIEW_VIEWPORTS,
  previewViewportById,
  type PreviewDeviceId,
} from "@/lib/preview/preview-viewport";

export const SITECRAFT_PREVIEW_READY = "sitecraft-preview-ready" as const;
export const SITECRAFT_PREVIEW_UPDATE = "sitecraft-preview-update" as const;
export const SITECRAFT_PREVIEW_SCROLL = "sitecraft-preview-scroll" as const;

export interface SitecraftPreviewUpdateMessage {
  type: typeof SITECRAFT_PREVIEW_UPDATE;
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
}

export interface SitecraftPreviewScrollMessage {
  type: typeof SITECRAFT_PREVIEW_SCROLL;
  sectionId: string;
}

export interface SitecraftPreviewReadyMessage {
  type: typeof SITECRAFT_PREVIEW_READY;
}

export type SitecraftPreviewMessage =
  | SitecraftPreviewUpdateMessage
  | SitecraftPreviewScrollMessage
  | SitecraftPreviewReadyMessage;

/** @deprecated Prefer previewViewportById("mobile").width */
export const MOBILE_PREVIEW_WIDTH = previewViewportById("mobile").width;

export const PREVIEW_FRAME_PATH = "/owner/preview-frame";

export { PREVIEW_VIEWPORTS, previewViewportById };
export type { PreviewDeviceId };

/** Validate postMessage payloads from the preview iframe parent. */
export function isSitecraftPreviewUpdate(
  data: unknown,
): data is SitecraftPreviewUpdateMessage {
  if (!data || typeof data !== "object") return false;
  const msg = data as Partial<SitecraftPreviewUpdateMessage>;
  return (
    msg.type === SITECRAFT_PREVIEW_UPDATE &&
    Boolean(msg.config && Array.isArray(msg.config.sections))
  );
}

export function isSitecraftPreviewScroll(
  data: unknown,
): data is SitecraftPreviewScrollMessage {
  if (!data || typeof data !== "object") return false;
  const msg = data as Partial<SitecraftPreviewScrollMessage>;
  return (
    msg.type === SITECRAFT_PREVIEW_SCROLL &&
    typeof msg.sectionId === "string" &&
    msg.sectionId.length > 0
  );
}
