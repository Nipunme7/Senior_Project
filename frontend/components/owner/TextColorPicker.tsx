"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  isHexTextColor,
  normalizeTextColor,
  textColorLabel,
  textColorSwatch,
  type TextColorValue,
} from "@/lib/fonts/text-color";

export interface ThemeColorSwatches {
  primary: string;
  secondary: string;
  accent: string;
}

interface TextColorPickerProps {
  label: string;
  value?: string;
  onChange: (value: TextColorValue) => void;
  theme: ThemeColorSwatches;
  /** Preview for Auto — white on photo bands, ink on light sections. */
  autoPreview?: "ink" | "white";
  /**
   * inline = compact swatch beside a Heading/Subheading label.
   * field = full labeled control (legacy).
   */
  variant?: "inline" | "field";
  /** Short word on the compact trigger. Default Color. */
  triggerLabel?: string;
}

const BRAND_OPTIONS: {
  id: TextColorValue;
  title: string;
  blurb: string;
}[] = [
  { id: "auto", title: "Auto", blurb: "Default for this section" },
  { id: "ink", title: "Ink", blurb: "Main text color" },
  { id: "accent", title: "Accent", blurb: "Brand highlight" },
  { id: "primary", title: "Background", blurb: "Page background color" },
  { id: "white", title: "White", blurb: "Bright on photos" },
  { id: "muted", title: "Muted", blurb: "Softer secondary line" },
];

/**
 * Compact swatch + popover: brand template chips or a custom hex.
 */
export function TextColorPicker({
  label,
  value,
  onChange,
  theme,
  autoPreview = "ink",
  variant = "inline",
  triggerLabel = "Color",
}: TextColorPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = normalizeTextColor(value, "auto");
  const isCustom = isHexTextColor(String(current));
  const swatch = textColorSwatch(current, theme, autoPreview);
  const [hexDraft, setHexDraft] = useState(
    isCustom ? String(current) : theme.accent,
  );
  const [hexSource, setHexSource] = useState(current);
  if (isCustom && current !== hexSource) {
    setHexSource(current);
    setHexDraft(String(current));
  } else if (!isCustom && current !== hexSource) {
    setHexSource(current);
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(next: TextColorValue) {
    onChange(next);
    if (next !== "auto" && !isHexTextColor(String(next))) {
      setOpen(false);
    }
  }

  const panel = open ? (
    <div
      id={listId}
      role="listbox"
      aria-label={label}
      className={`absolute z-40 mt-1.5 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-lg ${
        variant === "inline"
          ? "right-0 w-[min(100vw-2rem,18rem)]"
          : "left-0 right-0"
      }`}
    >
      <div className="border-b border-[#f1f5f9] px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0f766e]">
          Brand colors
        </p>
      </div>
      <div className="grid grid-cols-2 gap-1 p-2">
        {BRAND_OPTIONS.map((option) => {
          const selected = current === option.id;
          const chip = textColorSwatch(option.id, theme, autoPreview);
          return (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => pick(option.id)}
              className={`flex items-start gap-2 rounded-lg px-2 py-2 text-left transition ${
                selected
                  ? "bg-[#f0fdfa] ring-1 ring-[#0f766e]"
                  : "hover:bg-[#f8fafc]"
              }`}
            >
              <span
                className="mt-0.5 size-4 shrink-0 rounded border border-[#e2e8f0]"
                style={{ backgroundColor: chip }}
                aria-hidden
              />
              <span>
                <span className="block text-xs font-medium text-[#0f172a]">
                  {option.title}
                </span>
                <span className="block text-[10px] text-[#64748b]">
                  {option.blurb}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="border-t border-[#f1f5f9] px-3 py-3">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0f766e]">
          Custom
        </p>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={isHexTextColor(hexDraft) ? hexDraft : "#334155"}
            aria-label={`${label} custom color`}
            onChange={(event) => {
              const next = event.target.value.toUpperCase();
              setHexDraft(next);
              onChange(next);
            }}
            className="h-9 w-11 cursor-pointer rounded border border-[#e2e8f0] bg-white p-0.5"
          />
          <input
            type="text"
            value={hexDraft}
            spellCheck={false}
            placeholder="#334155"
            onChange={(event) => {
              const next = event.target.value.trim();
              setHexDraft(next);
              if (isHexTextColor(next)) {
                onChange(next.toUpperCase());
              }
            }}
            className="owner-input flex-1 font-mono text-xs uppercase"
          />
        </div>
      </div>
    </div>
  ) : null;

  if (variant === "inline") {
    return (
      <div ref={rootRef} className="relative shrink-0">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`${label} color`}
          title={`${label}: ${textColorLabel(current)}`}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e8f0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] hover:border-[#cbd5e1]"
        >
          <span
            className="size-3.5 shrink-0 rounded-sm border border-[#e2e8f0] shadow-sm"
            style={{ backgroundColor: swatch }}
            aria-hidden
          />
          {triggerLabel}
        </button>
        {panel}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <p className="mb-1.5 text-xs font-medium text-[#334155]">{label}</p>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-left text-sm text-[#0f172a] hover:border-[#cbd5e1]"
      >
        <span
          className="size-5 shrink-0 rounded-md border border-[#e2e8f0] shadow-sm"
          style={{ backgroundColor: swatch }}
          aria-hidden
        />
        <span className="flex-1 truncate">{textColorLabel(current)}</span>
        <span className="text-[10px] uppercase tracking-wide text-[#94a3b8]">
          {open ? "Close" : "Pick"}
        </span>
      </button>
      {panel}
    </div>
  );
}
