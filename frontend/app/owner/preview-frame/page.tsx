"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { SiteRenderer } from "@/renderer/SiteRenderer";
import {
  SITECRAFT_PREVIEW_READY,
  isSitecraftPreviewScroll,
  isSitecraftPreviewUpdate,
} from "@/lib/preview/mobile-preview-protocol";
import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";

/**
 * Isolated document for owner device previews.
 * Always renders production chrome (live) — same as /site/[slug].
 * Iframe width/height are the real CSS viewport for breakpoints.
 */
export default function OwnerPreviewFramePage() {
  const [config, setConfig] = useState<WebsiteConfig | null>(null);
  const [mediaById, setMediaById] = useState<Record<string, MediaAsset>>({});

  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-sitecraft-preview-frame", "");
    return () =>
      document.documentElement.removeAttribute("data-sitecraft-preview-frame");
  }, []);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data;

      if (isSitecraftPreviewUpdate(data)) {
        setConfig(data.config);
        setMediaById(data.mediaById ?? {});
        return;
      }

      if (isSitecraftPreviewScroll(data)) {
        window.setTimeout(() => {
          document.getElementById(data.sectionId)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 60);
      }
    }

    window.addEventListener("message", onMessage);
    window.parent.postMessage(
      { type: SITECRAFT_PREVIEW_READY },
      window.location.origin,
    );
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-6 text-sm text-slate-500">
        Loading preview…
      </div>
    );
  }

  return <SiteRenderer config={config} mediaById={mediaById} chrome="live" />;
}
