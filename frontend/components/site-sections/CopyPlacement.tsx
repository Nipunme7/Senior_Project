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
 * - Tablet / laptop / desktop (>= 768px): absolute x/y inside the photo band
 *   (overlay) or a small vertical nudge (flow). Unchanged composition.
 * - Phone (< 768px): the block stays in normal flow so it can never clip or
 *   overflow, but the same Up↔Down value still positions it inside the band
 *   (see `.site-overlay-slot` in globals.css) and Left↔Right sets alignment.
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
  const blockStyle: CSSProperties = overlay
    ? overlayCopyStyle(offsetX, offsetY)
    : textOffsetStyle(offsetX, offsetY);
  const block = (
    <div
      className={`${overlay ? "site-overlay-copy" : "site-flow-copy"} ${className}`.trim()}
      style={blockStyle}
    >
      {children}
    </div>
  );
  if (!overlay) return block;
  return (
    <div className="site-overlay-slot" style={overlayCopySlotStyle(offsetY)}>
      {block}
    </div>
  );
}