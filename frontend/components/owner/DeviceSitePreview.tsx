"use client";

import { useEffect, useRef, useState } from "react";
import {
  PREVIEW_FRAME_PATH,
  SITECRAFT_PREVIEW_READY,
  SITECRAFT_PREVIEW_SCROLL,
  SITECRAFT_PREVIEW_UPDATE,
  previewViewportById,
  type PreviewDeviceId,
} from "@/lib/preview/mobile-preview-protocol";
import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";

interface DeviceSitePreviewProps {
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
  /** Logical device viewport inside the iframe (not the builder window). */
  device?: PreviewDeviceId;
  scrollSectionId?: string | null;
  className?: string;
  /** Soft phone bezel for mobile preset. */
  showDeviceChrome?: boolean;
}

/**
 * Isolated preview: real iframe viewport + uniform scale-to-fit.
 * SiteRenderer inside always uses production (live) chrome — same as /site/[slug].
 */
export function DeviceSitePreview({
  config,
  mediaById,
  device = "desktop",
  scrollSectionId = null,
  className = "",
  showDeviceChrome = false,
}: DeviceSitePreviewProps) {
  const viewport = previewViewportById(device);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const readyRef = useRef(false);
  const [scale, setScale] = useState(1);

  function postUpdate() {
    const win = iframeRef.current?.contentWindow;
    if (!win || !readyRef.current) return;
    win.postMessage(
      {
        type: SITECRAFT_PREVIEW_UPDATE,
        config,
        mediaById,
      },
      window.location.origin,
    );
  }

  function postScroll(sectionId: string) {
    const win = iframeRef.current?.contentWindow;
    if (!win || !readyRef.current) return;
    win.postMessage(
      {
        type: SITECRAFT_PREVIEW_SCROLL,
        sectionId,
      },
      window.location.origin,
    );
  }

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== SITECRAFT_PREVIEW_READY) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      readyRef.current = true;
      postUpdate();
      if (scrollSectionId) postScroll(scrollSectionId);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handshake only
  }, []);

  useEffect(() => {
    postUpdate();
  }, [config, mediaById]);

  useEffect(() => {
    if (!scrollSectionId) return;
    postScroll(scrollSectionId);
  }, [scrollSectionId]);

  const phone = showDeviceChrome || device === "mobile";

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;

    function measure() {
      const el = hostRef.current;
      if (!el) return;
      // Account for the optional 28px phone top bezel so the frame never clips.
      const availW = Math.max(0, el.clientWidth);
      const availH = Math.max(0, el.clientHeight);
      if (availW < 32 || availH < 32) return;
      const chromeH = phone ? 28 : 0;
      const next = Math.min(
        availW / viewport.width,
        availH / (viewport.height + chromeH),
        1,
      );
      setScale(Number(next.toFixed(4)));
    }

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, [viewport.width, viewport.height, phone]);

  const scaledW = viewport.width * scale;
  const scaledH = viewport.height * scale;

  return (
    <div
      ref={hostRef}
      className={`flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-white ${className}`.trim()}
      data-preview-device={viewport.id}
      data-preview-scale={scale}
    >
      <div
        className={
          phone
            ? "overflow-hidden rounded-[1.75rem] border border-[#334155] bg-white shadow-2xl"
            : "overflow-hidden rounded-sm bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.08),0_12px_40px_rgba(15,23,42,0.1)]"
        }
        style={{ width: scaledW, height: phone ? scaledH + 28 * scale : scaledH }}
      >
        {phone ? (
          <div
            className="flex items-center justify-center border-b border-[#e2e8f0] bg-[#f8fafc]"
            style={{ height: 28 * scale }}
          >
            <span
              className="rounded-full bg-[#cbd5e1]"
              style={{ width: 64 * scale, height: 6 * scale }}
            />
          </div>
        ) : null}
        <div
          className="relative overflow-hidden bg-white"
          style={{ width: scaledW, height: scaledH }}
        >
          <iframe
            ref={iframeRef}
            aria-label={`${viewport.label} site preview`}
            src={PREVIEW_FRAME_PATH}
            className="absolute left-0 top-0 border-0 bg-white"
            style={{
              width: viewport.width,
              height: viewport.height,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
            onLoad={() => {
              window.setTimeout(() => {
                readyRef.current = true;
                postUpdate();
                if (scrollSectionId) postScroll(scrollSectionId);
              }, 80);
            }}
          />
        </div>
      </div>
    </div>
  );
}
