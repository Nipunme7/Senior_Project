"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type {
  NavbarBrandSide,
  NavbarLinksAlign,
  NavbarMobileMenuStyle,
  NavbarSectionConfig,
} from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import type { CSSProperties } from "react";
import {
  navBrandFontSize,
  navTextSizeRem,
  normalizeSiteFontId,
  normalizeSizeScale,
  normalizeTextSizeScale,
  siteFontFamily,
} from "@/lib/fonts/site-fonts";
import {
  catalogButtonPaintStyle,
  resolveTextColorCss,
} from "@/lib/fonts/text-color";

/**
 * Ported from HyperUI marketing headers (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/headers/1.html
 *
 * Phone schema (&lt; md / 768): brand + Visit + hamburger; links in a panel.
 * Tablet+ : full desktop row (Brand · links · Visit), no hamburger.
 * Overlay variants stay in flow with a negative margin so the hero slides under.
 */

function normalizeMobileMenuStyle(
  value: string | undefined | null,
  overlay: boolean,
): NavbarMobileMenuStyle {
  if (value === "solid" || value === "frosted" || value === "clear") {
    return value;
  }
  return overlay ? "clear" : "solid";
}

function normalizeBrandSide(value: string | undefined | null): NavbarBrandSide {
  return value === "right" ? "right" : "left";
}

function normalizeLinksAlign(value: string | undefined | null): NavbarLinksAlign {
  return value === "left" || value === "right" || value === "center"
    ? value
    : "center";
}

/** Map slider 1–10 (or legacy sm–xl) → CSS gap rem. */
function linkGapRem(value: string | number | undefined | null): string {
  const scale = normalizeSizeScale(
    typeof value === "string" &&
      (value === "sm" || value === "md" || value === "lg" || value === "xl")
      ? value === "sm"
        ? 3
        : value === "md"
          ? 5
          : value === "lg"
            ? 7
            : 9
      : value,
    5,
  );
  const rem = 0.2 + scale * 0.18;
  return `${rem.toFixed(2)}rem`;
}

function linksJustifyClass(align: NavbarLinksAlign): string {
  if (align === "left") return "justify-start";
  if (align === "right") return "justify-end";
  return "justify-center";
}

function mobilePanelClass(
  style: NavbarMobileMenuStyle,
  overlay: boolean,
): string {
  const place =
    "absolute left-3 right-3 top-full z-50 mt-2 max-h-[min(70vh,28rem)] overflow-y-auto rounded-xl p-3 shadow-xl md:hidden";

  if (style === "frosted") {
    return overlay
      ? `${place} border border-white/15 bg-black/75 backdrop-blur-md`
      : `${place} border border-[var(--site-secondary)]/15 bg-[var(--site-primary)]/95 backdrop-blur-md`;
  }
  if (style === "clear") {
    return overlay
      ? `${place} border border-white/20 bg-black/80 backdrop-blur-sm`
      : `${place} border border-[var(--site-secondary)]/15 bg-[var(--site-primary)]`;
  }
  return overlay
    ? `${place} border border-white/10 bg-black/95`
    : `${place} border border-[var(--site-secondary)]/15 bg-[var(--site-primary)]`;
}

function mobileLinkClass(overlay: boolean): string {
  return overlay
    ? "flex min-h-11 items-center rounded-lg px-3 py-2 text-base font-medium text-white transition hover:bg-white/15"
    : "flex min-h-11 items-center rounded-lg px-3 py-2 text-base font-medium text-[var(--site-secondary)]/85 transition hover:bg-[var(--site-secondary)]/10";
}

export function NavbarSection({
  id,
  variant,
  props,
}: SectionComponentProps<NavbarSectionConfig>) {
  const brandName = props.brandName ?? "Home";
  const links = props.links ?? [];
  const [open, setOpen] = useState(false);
  const panelDomId = useId();
  const headerRef = useRef<HTMLElement>(null);
  /** Exact navbar height — overlay navs pull the next section up by this much. */
  const [navHeight, setNavHeight] = useState<number | null>(null);
  const overlay =
    variant === "transparent-overlay" || variant === "floating-pill";
  const mobileMenuStyle = normalizeMobileMenuStyle(
    props.mobileMenuStyle,
    overlay,
  );
  const brandSide = normalizeBrandSide(props.brandSide);
  const linksAlign = normalizeLinksAlign(props.linksAlign);
  const linkGap = linkGapRem(props.linkGap);

  // A fixed `-mb-*` never matches the real navbar height (it changes with bar
  // height, font sizes, composition scale), which left a background-coloured
  // strip above the hero. Measure it so the hero always starts at y = 0.
  useLayoutEffect(() => {
    if (!overlay) return;
    const el = headerRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      setNavHeight((prev) => (prev === h ? prev : h));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [overlay]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const brandScale = normalizeTextSizeScale(props.brandSize, 5);
  const linkScale = normalizeTextSizeScale(props.linkSize, 4);
  const ctaScale = normalizeTextSizeScale(props.ctaSize, brandScale);
  const barHeightScale = normalizeSizeScale(
    props.barHeight,
    Math.min(10, Math.max(brandScale, linkScale, ctaScale)),
  );
  const brandFont = normalizeSiteFontId(props.brandFont, "fraunces");
  const linkFont = normalizeSiteFontId(props.linkFont, "source-sans");

  // Horizontal offset sliders are intentionally not applied here.
  // Placement uses brandSide + linksAlign only.
  // Brand uses fluid sizing so mobile stays compact & readable without truncation,
  // while desktop reaches the exact owner slider scale.
  const brandSizeStyle: CSSProperties = {
    fontFamily: siteFontFamily(brandFont),
    fontSize: navBrandFontSize(brandScale),
    lineHeight: 1.2,
  };
  const linkColorCss = resolveTextColorCss(props.linkColor);
  const linkSizeStyle: CSSProperties = {
    fontFamily: siteFontFamily(linkFont),
    fontSize: navTextSizeRem(linkScale),
    lineHeight: 1.2,
    ...(linkColorCss ? { color: linkColorCss } : {}),
  };
  const mobileLinkStyle: CSSProperties = {
    fontFamily: siteFontFamily(linkFont),
    ...(linkColorCss ? { color: linkColorCss } : {}),
  };
  const ctaPadY = (0.35 + ctaScale * 0.08).toFixed(2);
  const ctaPadX = (0.75 + ctaScale * 0.12).toFixed(2);
  const ctaPaint = catalogButtonPaintStyle({
    color: props.ctaColor,
    background: props.ctaBackgroundColor,
  });
  const ctaSizeStyle: CSSProperties = {
    fontFamily: siteFontFamily(linkFont),
    fontSize: navTextSizeRem(ctaScale),
    lineHeight: 1.15,
    padding: `${ctaPadY}rem ${ctaPadX}rem`,
    ...ctaPaint,
  };
  const barPadY = (0.4 + barHeightScale * 0.16).toFixed(2);
  const barPadStyle: CSSProperties = {
    ["--nav-pad-y" as string]: `${barPadY}rem`,
  };

  const linkClass = overlay
    ? "text-white/90 transition hover:text-white"
    : "text-[var(--site-secondary)]/55 transition hover:text-[var(--site-secondary)]";
  const brandClass = overlay
    ? "font-bold text-white"
    : "font-bold text-[var(--site-accent)]";
  const menuBtnClass = overlay
    ? "inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-white/10 text-white transition hover:bg-white/20 md:hidden"
    : "inline-flex size-11 shrink-0 items-center justify-center rounded-md bg-[var(--site-secondary)]/10 text-[var(--site-secondary)]/65 transition hover:text-[var(--site-secondary)] md:hidden";

  const brand = (
    <a
      className="flex min-w-0 flex-1 items-center md:flex-initial md:shrink-0"
      href="#top"
      title={brandName}
    >
      <span
        className={`${brandClass} block break-words text-balance line-clamp-2 md:line-clamp-none md:whitespace-nowrap`}
        style={brandSizeStyle}
      >
        {brandName}
      </span>
    </a>
  );

  const desktopLinks = (
    <nav
      aria-label="Global"
      className={`hidden min-w-0 flex-1 md:flex md:items-center ${linksJustifyClass(linksAlign)}`}
    >
      <ul className="flex items-center" style={{ gap: linkGap }}>
        {links.map((link) => (
          <li key={`${link.label}-${link.href}`} className="flex items-center">
            <a className={linkClass} href={link.href} style={linkSizeStyle}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );

  const actions = (
    <div className="flex shrink-0 items-center gap-2 sm:gap-4">
      {props.ctaLabel && props.ctaHref ? (
        <a
          // Phone: the CTA lives in the hamburger menu only (frees room for the brand).
          className="hidden min-h-11 shrink-0 items-center justify-center rounded-md bg-[var(--site-accent)] font-medium text-[var(--site-primary)] transition hover:opacity-90 md:inline-flex"
          href={props.ctaHref}
          style={ctaSizeStyle}
        >
          {props.ctaLabel}
        </a>
      ) : null}
      <button
        type="button"
        className={menuBtnClass}
        aria-expanded={open}
        aria-controls={panelDomId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        {open ? (
          <svg
            aria-hidden
            xmlns="http://www.w3.org/2000/svg"
            className="size-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg
            aria-hidden
            xmlns="http://www.w3.org/2000/svg"
            className="size-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>
    </div>
  );

  const inner =
    brandSide === "right" ? (
      <>
        {actions}
        {desktopLinks}
        {brand}
      </>
    ) : (
      <>
        {brand}
        {desktopLinks}
        {actions}
      </>
    );

  const mobileNav = open ? (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-black/35 md:hidden"
        aria-label="Close menu"
        onClick={() => setOpen(false)}
      />
      <nav
        id={panelDomId}
        aria-label="Mobile"
        className={mobilePanelClass(mobileMenuStyle, overlay)}
      >
        <ul className="space-y-0.5">
          {links.map((link) => (
            <li key={`m-${link.label}-${link.href}`}>
              <a
                className={mobileLinkClass(overlay)}
                href={link.href}
                style={mobileLinkStyle}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            </li>
          ))}
          {props.ctaLabel && props.ctaHref ? (
            <li key="m-cta">
              <a
                className="mt-2 flex min-h-11 items-center justify-center rounded-lg bg-[var(--site-accent)] px-4 py-2.5 text-center text-base font-medium text-[var(--site-primary)]"
                href={props.ctaHref}
                onClick={() => setOpen(false)}
              >
                {props.ctaLabel}
              </a>
            </li>
          ) : null}
        </ul>
      </nav>
    </>
  ) : null;

  const overlayPullStyle: CSSProperties = {
    marginBottom: navHeight != null ? -navHeight : "-4rem",
  };

  const rowClass = "flex w-full items-center justify-between gap-3 sm:gap-6";
  const railClass =
    "site-rail site-rail--nav relative mx-auto w-full overflow-visible px-4 sm:px-6 lg:px-8";

  if (variant === "floating-pill") {
    return (
      <header
        id={id}
        ref={headerRef}
        className="site-nav-overlay relative z-30 overflow-visible bg-transparent pb-3 pt-3 md:pb-4 md:pt-4"
        style={overlayPullStyle}
      >
        <div className={railClass}>
          <div
            className={`${rowClass} site-nav-pad rounded-2xl border border-white/20 bg-black/45 px-4 shadow-lg backdrop-blur-md sm:px-5 md:rounded-full`}
            style={barPadStyle}
          >
            {inner}
          </div>
          {mobileNav}
        </div>
      </header>
    );
  }

  if (variant === "transparent-overlay") {
    return (
      <header
        id={id}
        ref={headerRef}
        className="site-nav-overlay relative z-30 overflow-visible bg-transparent"
        style={overlayPullStyle}
      >
        <div className="relative overflow-visible bg-gradient-to-b from-black/45 via-black/15 to-transparent">
          <div
            className={`${railClass} ${rowClass} site-nav-pad`}
            style={barPadStyle}
          >
            {inner}
          </div>
          {mobileNav}
        </div>
      </header>
    );
  }

  return (
    <header
      id={id}
      className="relative z-20 overflow-visible border-b border-[var(--site-secondary)]/10 bg-[var(--site-primary)]"
    >
      <div
        className={`${railClass} ${rowClass} site-nav-pad`}
        style={barPadStyle}
      >
        {inner}
        {mobileNav}
      </div>
    </header>
  );
}
