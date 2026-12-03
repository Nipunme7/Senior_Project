"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

interface SiteSectionMotionProps {
  children: ReactNode;
  /** 0-based index among rendered sections — staggers entrance slightly. */
  index: number;
  /** First-viewport sections (nav/hero) should not wait for scroll. */
  eager?: boolean;
  /** Extra classes (e.g. z-index so overlay nav stays above hero). */
  className?: string;
  /** Optional inline styles (e.g. stacking order between content sections). */
  style?: CSSProperties;
}

/**
 * Scroll-reveal wrapper for catalog sections.
 * Honors prefers-reduced-motion. No decorative section connectors.
 */
export function SiteSectionMotion({
  children,
  index,
  eager = false,
  className,
  style,
}: SiteSectionMotionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      setReduceMotion(false);
      return;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (eager || reduceMotion || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, reduceMotion]);

  return (
    <div
      ref={ref}
      className={["site-section-motion", className].filter(Boolean).join(" ")}
      data-visible={visible || reduceMotion ? "true" : "false"}
      style={
        {
          "--site-motion-delay": `${Math.min(index, 6) * 40}ms`,
          ...style,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
