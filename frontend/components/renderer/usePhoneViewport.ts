"use client";

import { useSyncExternalStore } from "react";
import { SITE_COMPOSITION_MIN_WIDTH } from "@/lib/preview/site-composition";

/** Phone = below Tailwind `md` (768px) — same split as the composition lock. */
export const PHONE_MEDIA_QUERY = `(max-width: ${SITE_COMPOSITION_MIN_WIDTH - 1}px)`;

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia(PHONE_MEDIA_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(PHONE_MEDIA_QUERY).matches;
}

/**
 * True when the real viewport is a phone (<768px). Server render is false
 * (desktop props); phones switch to their overrides right after hydration.
 * Owner device iframes are client-only, so they never flash.
 */
export function usePhoneViewport(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
