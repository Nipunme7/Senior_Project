"use client";

import { createContext, useContext } from "react";

/** studio = capped editing card; live = full-bleed published / full preview. */
export type SiteChrome = "studio" | "live";

const SiteChromeContext = createContext<SiteChrome>("live");

export const SiteChromeProvider = SiteChromeContext.Provider;

export function useSiteChrome(): SiteChrome {
  return useContext(SiteChromeContext);
}
