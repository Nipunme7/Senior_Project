"use client";

import { DeviceSitePreview } from "@/components/owner/DeviceSitePreview";
import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";

interface MobileSitePreviewProps {
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
  scrollSectionId?: string | null;
  className?: string;
  /** Kept for call-site compat; iframe height is the mobile viewport. */
  heightClassName?: string;
}

/**
 * Phone preview: 390×844 iframe (same renderer as publish) + soft device chrome.
 */
export function MobileSitePreview({
  config,
  mediaById,
  scrollSectionId = null,
  className = "",
}: MobileSitePreviewProps) {
  return (
    <DeviceSitePreview
      config={config}
      mediaById={mediaById}
      device="mobile"
      scrollSectionId={scrollSectionId}
      className={className}
      showDeviceChrome
    />
  );
}
