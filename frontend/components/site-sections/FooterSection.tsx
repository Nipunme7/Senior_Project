import type { FooterSectionConfig } from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import { SocialLinksList } from "@/components/site-sections/SocialLinksList";
import { mitSectionXPad, sectionPadProps } from "@/components/site-sections/mit-ui";
import {
  normalizeSiteFontId,
  normalizeTextSizeScale,
  siteFontFamily,
  uiTextSizeRem,
} from "@/lib/fonts/site-fonts";

/**
 * Ported from HyperUI marketing footers (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/footers/2.html
 */

export function FooterSection({
  id,
  variant = "basic",
  props,
}: SectionComponentProps<FooterSectionConfig>) {
  const year = new Date().getFullYear();
  const copyright = props.copyright ?? `© ${year}`;
  const links = props.links ?? [];
  const brandName = props.brandName ?? props.tagline;
  const brandScale = normalizeTextSizeScale(props.brandSize, 5);
  const linkScale = normalizeTextSizeScale(props.linkSize, 4);
  const brandFont = normalizeSiteFontId(props.brandFont, "fraunces");
  const linkFont = normalizeSiteFontId(props.linkFont, "source-sans");
  const brandStyle = {
    fontFamily: siteFontFamily(brandFont),
    fontSize: uiTextSizeRem(brandScale),
  };
  const linkStyle = {
    fontFamily: siteFontFamily(linkFont),
    fontSize: uiTextSizeRem(linkScale),
  };
  const pad = sectionPadProps(props.sectionHeight);

  if (variant === "mega-columns") {
    const mid = Math.ceil(links.length / 2) || 0;
    const columnA = links.slice(0, mid);
    const columnB = links.slice(mid);

    return (
      <footer id={id} className="border-t border-[var(--site-secondary)]/15 bg-[var(--site-primary)]">
        <div
          className={`site-rail mx-auto ${pad.style ? mitSectionXPad : "px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16"}`}
          style={pad.style}
        >
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="min-w-0 max-w-md">
              {brandName ? (
                <p
                  className="font-semibold break-words text-[var(--site-accent)]"
                  style={brandStyle}
                >
                  {brandName}
                </p>
              ) : null}
              {props.tagline && brandName !== props.tagline ? (
                <p
                  className="mt-3 break-words text-pretty text-[var(--site-secondary)]/65 sm:mt-4"
                  style={linkStyle}
                >
                  {props.tagline}
                </p>
              ) : null}
              <SocialLinksList social={props.social} className="mt-5 sm:mt-6" />
            </div>
            {columnA.length > 0 || columnB.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
                {columnA.length > 0 ? (
                  <nav aria-label="Footer links" className="min-w-0">
                    <ul className="space-y-1.5">
                      {columnA.map((link) => (
                        <li key={`${link.href}-${link.label}`}>
                          <a
                            href={link.href}
                            className="inline-flex min-h-10 items-center break-words text-[var(--site-secondary)]/65 hover:text-[var(--site-secondary)]"
                            style={linkStyle}
                          >
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                ) : null}
                {columnB.length > 0 ? (
                  <nav aria-label="More footer links" className="min-w-0">
                    <ul className="space-y-1.5">
                      {columnB.map((link) => (
                        <li key={`${link.href}-${link.label}`}>
                          <a
                            href={link.href}
                            className="inline-flex min-h-10 items-center break-words text-[var(--site-secondary)]/65 hover:text-[var(--site-secondary)]"
                            style={linkStyle}
                          >
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                ) : null}
              </div>
            ) : null}
          </div>
          <p className="mt-8 border-t border-[var(--site-secondary)]/15 pt-6 text-sm break-words text-[var(--site-secondary)]/55 sm:mt-12 sm:pt-8">
            {copyright}
          </p>
        </div>
      </footer>
    );
  }

  // HyperUI centered footer
  return (
    <footer id={id} className="border-t border-[var(--site-secondary)]/15 bg-[var(--site-primary)]">
      <div
        className={`site-rail mx-auto text-center ${
          pad.style ? mitSectionXPad : "px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
        }`}
        style={pad.style}
      >
        {brandName ? (
          <p
            className="font-semibold break-words text-[var(--site-accent)]"
            style={brandStyle}
          >
            {brandName}
          </p>
        ) : null}
        {links.length > 0 ? (
          <nav aria-label="Footer" className="mt-6 sm:mt-8">
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 sm:gap-x-8">
              {links.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-10 items-center break-words text-[var(--site-secondary)]/65 hover:text-[var(--site-secondary)]"
                    style={linkStyle}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <div className="mt-6 flex justify-center sm:mt-8">
          <SocialLinksList social={props.social} align="center" />
        </div>
        <div className="mt-6 sm:mt-8">
          <p className="text-sm break-words text-[var(--site-secondary)]/55">
            {copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
