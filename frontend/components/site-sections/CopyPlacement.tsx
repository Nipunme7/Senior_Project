import type { CSSProperties, ReactNode } from "react";
import {
  overlayCopySlotStyle,
  overlayCopyStyle,
  textOffsetStyle,
} from "@/lib/fonts/site-fonts";

/**
 * One placement contract for every copy block (hero, About, Services, any
 * future section) so the owner's Left↔Right / Up↔Down sliders behave the same
 * everywhere:
 *
 * - Overlay Up↔Down 0–100 travels the photo band (top → bottom) on every device.
 * - Overlay Left↔Right 0–100 slides a readable column across the photo.
 * - In-flow copy (About split, etc.) uses the same 0–100 sliders on the section.
 *
 * Phone-only edits arrive as `mobileProps` and are merged before this renders,
 * so a phone offset never changes the >= 768px layout.
 */
export function CopyPlacement({
  overlay,
  offsetX,
  offsetY,
  className = "",
  children,
}: {
  overlay: boolean;
  offsetX: number;
  offsetY: number;
  className?: string;
  children: ReactNode;
}) {
  const free = /\bsite-place-free\b/.test(className);
  const blockStyle: CSSProperties = overlay
    ? overlayCopyStyle(offsetX, offsetY, { pinToRail: !free })
    : textOffsetStyle(offsetX, offsetY);
  const block = (
    <div
      className={`${overlay ? "site-overlay-copy" : "site-flow-copy"} ${className}`.trim()}
      style={blockStyle}
    >
      {children}
    </div>
  );
  if (!overlay) {
    return <div className="site-flow-copy-track">{block}</div>;
  }
  return (
    <div className="site-overlay-slot" style={overlayCopySlotStyle(offsetY)}>
      {block}
    </div>
  );
}