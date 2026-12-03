"use client";

import { DeviceSitePreview } from "@/components/owner/DeviceSitePreview";
import type { PreviewDeviceId } from "@/lib/preview/preview-viewport";
import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";

interface DesktopSitePreviewProps {
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
  scrollSectionId?: string | null;
  className?: string;
  /** Defaults to desktop (1440×900). Use laptop/tablet when the studio selects them. */
  device?: Exclude<PreviewDeviceId, "mobile">;
}

/**
 * Owner preview for desktop-class devices.
 * Renders the same SiteRenderer as published `/site/…` inside a fixed
 * iframe viewport, then scales the whole frame to fit the editor.
 */
export function DesktopSitePreview({
  config,
  mediaById,
  scrollSectionId = null,
  className = "",
  device = "desktop",
}: DesktopSitePreviewProps) {
  return (
    <DeviceSitePreview
      config={config}
      mediaById={mediaById}
      device={device}
      scrollSectionId={scrollSectionId}
      className={className}
    />
  );
}
