"use client";

import type { CSSProperties, MouseEvent } from "react";
import { SiteChromeProvider } from "@/components/renderer/SiteChromeContext";
import { SiteCompositionLock } from "@/components/renderer/SiteCompositionLock";
import { SiteSectionMotion } from "@/components/renderer/SiteSectionMotion";
import { usePhoneViewport } from "@/components/renderer/usePhoneViewport";
import { componentMap } from "@/renderer/componentMap";
import { resolveMedia } from "@/lib/media";
import { sectionWithPhoneProps } from "@/lib/sites/mobile-overrides";
import { resolveSectionId } from "@/lib/sites/section-anchors";
import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";
import { enrichFooterFromSite } from "@/lib/sites/footer-ready";

/** Inputs required to render a generated site from structured data. */
export interface SiteRendererProps {
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
  /**
   * Always use `"live"` for owner device iframes and public `/site/…`.
   * `"studio"` remains only for rare inline embeds; prefer DeviceSitePreview.
   */
  chrome?: "studio" | "live";
}

/**
 * Scroll to an in-page section. Uses scrollIntoView so it works inside the
 * studio's overflow preview panel (plain hash navigation only moves the window).
 * Resolves stale `#type_01` hashes onto the real section id so a Wines page
 * never silently lands on the hero.
 */
function scrollToHashTarget(
  href: string,
  sections: WebsiteConfig["sections"],
): boolean {
  if (!href.startsWith("#") || href === "#") return false;
  const wanted = href === "#top" ? "hero" : href;
  const id =
    resolveSectionId(sections, wanted) ??
    (href === "#top" ? "hero_01" : null);
  if (!id) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}

/**
 * Maps each `WebsiteConfig` section to a catalog React component.
 * Unknown section types are skipped so invalid AI output cannot crash the page.
 * Sections reveal on scroll. No decorative “connectors” — HyperUI sections
 * already define their own edges; gradient bands often look like white haze.
 *
 * Theme contract (owner brand / recipe):
 * - primaryColor → page background (--site-primary)
 * - secondaryColor → ink / body text (--site-secondary)
 * - accentColor → CTAs / highlights (--site-accent)
 * HyperUI structure; colors always come from this theme.
 */
export function SiteRenderer({
  config,
  mediaById,
  chrome = "live",
}: SiteRendererProps) {
  const { theme } = config;
  const secondaryColor = theme.secondaryColor ?? "#F4EFE7";
  const templateClass = theme.templateId
    ? `site-template-${theme.templateId}`
    : "site-template-auto-detail";
  const studioChrome = chrome === "studio";
  // Phone-only style/position overrides (mobileProps) apply below md ONLY.
  const isPhone = usePhoneViewport();

  const renderConfig = enrichFooterFromSite(config);
  const renderable = renderConfig.sections.filter(
    (section) => Boolean(componentMap[section.type]),
  );

  function onShellClick(event: MouseEvent<HTMLDivElement>) {
    const anchor = (event.target as HTMLElement | null)?.closest?.("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href?.startsWith("#")) return;
    if (scrollToHashTarget(href, renderConfig.sections)) {
      event.preventDefault();
    }
  }

  const themeVars = {
    backgroundColor: theme.primaryColor,
    color: secondaryColor,
    "--site-primary": theme.primaryColor,
    "--site-secondary": secondaryColor,
    "--site-accent": theme.accentColor,
  } as CSSProperties;

  return (
    <SiteChromeProvider value={chrome}>
      <div
        className={`site-frame${studioChrome ? " site-frame--studio" : ""}`}
        style={studioChrome ? undefined : themeVars}
      >
        {/* Live only: tablet+ scales a 1440 canvas; phone stays fluid (own schema). */}
        <SiteCompositionLock enabled={!studioChrome}>
          <div
            className={`site-shell font-sans antialiased ${templateClass}${
              studioChrome ? " site-shell--studio" : " site-min-screen"
            }`}
            data-site={renderConfig.siteName}
            data-style={theme.style}
            data-template={theme.templateId ?? "auto-detail"}
            data-chrome={chrome}
            onClick={onShellClick}
            style={themeVars}
          >
            {renderable.map((section, index) => {
              const Component = componentMap[section.type];
              if (!Component) return null;

              const isNavOrHero =
                section.type === "navbar" || section.type === "hero";
              // Transform on motion wrappers creates stacking contexts; without an
              // explicit z-index the hero (later sibling) paints over overlay nav.
              // Later content sections stack above earlier ones and isolate paint so
              // full-bleed overlays can't collide with the next heading.
              // Keep overflow visible on photo bands so % height / full images aren't clipped.
              const layerClass =
                section.type === "navbar"
                  ? "relative z-30 overflow-visible"
                  : section.type === "hero"
                    ? "relative z-0 isolate overflow-visible"
                    : `relative isolate overflow-visible bg-[var(--site-primary)]`;

              return (
                <SiteSectionMotion
                  key={section.id}
                  index={index}
                  eager={isNavOrHero || index === 0}
                  className={layerClass}
                  style={
                    section.type !== "navbar" && section.type !== "hero"
                      ? { zIndex: index + 1 }
                      : undefined
                  }
                >
                  <Component
                    {...(isPhone ? sectionWithPhoneProps(section) : section)}
                    media={resolveMedia(section.mediaIds, mediaById)}
                    mobileMedia={resolveMedia(
                      section.mobileMediaIds,
                      mediaById,
                    )}
                    theme={theme}
                  />
                </SiteSectionMotion>
              );
            })}
          </div>
        </SiteCompositionLock>
      </div>
    </SiteChromeProvider>
  );
}
