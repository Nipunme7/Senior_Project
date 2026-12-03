"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  SITE_COMPOSITION_MIN_WIDTH,
  SITE_COMPOSITION_WIDTH,
  compositionScaleForWidth,
} from "@/lib/preview/site-composition";

interface SiteCompositionLockProps {
  children: ReactNode;
  /** When false, children render fluid (phone path / studio card embeds). */
  enabled?: boolean;
}

type Paint =
  | { mode: "fluid" }
  | {
      mode: "scaled";
      scale: number;
      contentHeight: number;
      viewportHeight: number;
    };

/**
 * Tablet+ (≥768, not exactly 1440): lay out on a fixed 1440px canvas (Desktop
 * preview width), then uniformly scale to the viewport. Phone stays fluid with
 * its own layout schema. Exact 1440 stays fluid (no transform). Studio chrome
 * disables this wrapper.
 */
export function SiteCompositionLock({
  children,
  enabled = true,
}: SiteCompositionLockProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [paint, setPaint] = useState<Paint>({ mode: "fluid" });

  useLayoutEffect(() => {
    if (!enabled) return;
    const outer = outerRef.current;
    const canvas = canvasRef.current;
    if (!outer || !canvas) return;

    let raf = 0;

    function measure() {
      const host = outerRef.current;
      const artboard = canvasRef.current;
      if (!host || !artboard) return;

      const docWidth = document.documentElement.clientWidth || host.clientWidth;
      const hostWidth = Math.min(host.clientWidth, docWidth);
      if (hostWidth <= 0) return;

      const { active, scale } = compositionScaleForWidth(hostWidth);
      // Exact desktop width: fluid — published 1440 matches preview with no transform.
      if (!active || Math.abs(scale - 1) < 0.0005) {
        setPaint((prev) => (prev.mode === "fluid" ? prev : { mode: "fluid" }));
        return;
      }

      const viewportHeight = window.innerHeight || 800;
      // While scaled, artboard is position:absolute — read scrollHeight from
      // children at the fixed composition width.
      const contentHeight = Math.max(
        artboard.scrollHeight,
        artboard.offsetHeight,
        Math.ceil(viewportHeight / scale),
      );

      setPaint((prev) => {
        if (
          prev.mode === "scaled" &&
          Math.abs(prev.scale - scale) < 0.0005 &&
          Math.abs(prev.contentHeight - contentHeight) < 1 &&
          Math.abs(prev.viewportHeight - viewportHeight) < 1
        ) {
          return prev;
        }
        return { mode: "scaled", scale, contentHeight, viewportHeight };
      });
    }

    function schedule() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    }

    measure();
    // Older browsers / jsdom: fall back to window resize only.
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(schedule)
        : null;
    ro?.observe(outer);
    ro?.observe(canvas);

    function onImgLoad(event: Event) {
      if ((event.target as HTMLElement | null)?.tagName === "IMG") schedule();
    }
    canvas.addEventListener("load", onImgLoad, true);
    window.addEventListener("resize", schedule);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      canvas.removeEventListener("load", onImgLoad, true);
      window.removeEventListener("resize", schedule);
    };
  }, [enabled]);

  if (!enabled) {
    return <>{children}</>;
  }

  const scaled = paint.mode === "scaled";
  const scale = scaled ? paint.scale : 1;
  const contentHeight = scaled ? paint.contentHeight : 0;
  const visualHeight = scaled ? contentHeight * scale : undefined;
  const viewportH = scaled ? paint.viewportHeight : 800;
  const screenMin = Math.ceil(viewportH / scale);

  const outerStyle: CSSProperties | undefined = scaled
    ? { height: visualHeight }
    : undefined;

  const clipStyle: CSSProperties = scaled
    ? {
        width: "100%",
        maxWidth: "100%",
        height: visualHeight,
        overflow: "hidden",
        position: "relative",
      }
    : {
        width: "100%",
        maxWidth: "100%",
      };

  const canvasStyle: CSSProperties = scaled
    ? {
        width: SITE_COMPOSITION_WIDTH,
        minHeight: screenMin,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        position: "absolute",
        top: 0,
        left: 0,
        ["--site-screen-min" as string]: `${screenMin}px`,
        ["--site-composition-scale" as string]: String(scale),
      }
    : {
        width: "100%",
      };

  return (
    <div
      ref={outerRef}
      className="site-composition-outer w-full"
      data-composition={scaled ? "scaled" : "fluid"}
      data-composition-min={SITE_COMPOSITION_MIN_WIDTH}
      data-composition-width={SITE_COMPOSITION_WIDTH}
      data-composition-scale={scaled ? scale : 1}
      style={outerStyle}
    >
      <div className="site-composition-clip" style={clipStyle}>
        <div
          ref={canvasRef}
          className="site-composition-canvas"
          data-scaled={scaled ? "true" : "false"}
          style={canvasStyle}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
