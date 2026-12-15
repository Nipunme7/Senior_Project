import type { CSSProperties } from "react";
import type { FooterSectionConfig, SocialLinks } from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import {
  hasSocialLinks,
  SocialLinksList,
} from "@/components/site-sections/SocialLinksList";
import {
  footerStageMinRem,
  mitSectionXPad,
  sectionPadYRem,
} from "@/components/site-sections/mit-ui";
import { CopyPlacement } from "@/components/site-sections/CopyPlacement";
import {
  normalizeOffset,
  normalizeSiteFontId,
  normalizeTextSizeScale,
  siteFontFamily,
  uiTextSizeRem,
} from "@/lib/fonts/site-fonts";
import { RichCopy } from "@/components/site-sections/LinkedText";
import { readTextHref } from "@/lib/sites/text-hrefs";

/**
 * Ported from HyperUI marketing footers (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/footers/2.html
 */

/** Wrap at @ so addresses never split inside “.com”. */
function EmailLine({ email }: { email: string }) {
  const at = email.lastIndexOf("@");
  if (at <= 0 || at >= email.length - 1) {
    return <>{email}</>;
  }
  return (
    <>
      {email.slice(0, at + 1)}
      <wbr />
      {email.slice(at + 1)}
    </>
  );
}

function FooterFacts({
  address,
  phone,
  email,
  hours,
  social,
  linkStyle,
  textHrefs,
}: {
  address?: string;
  phone?: string;
  email?: string;
  hours?: string;
  social?: SocialLinks;
  linkStyle: CSSProperties;
  textHrefs?: Record<string, string>;
}) {
  const items = [
    address?.trim()
      ? {
          label: "Location",
          body: address.trim(),
          href: readTextHref(textHrefs, "address") || undefined,
        }
      : null,
    phone?.trim()
      ? {
          label: "Phone",
          body: phone.trim(),
          href:
            readTextHref(textHrefs, "phone") || `tel:${phone.trim()}`,
        }
      : null,
    email?.trim()
      ? {
          label: "Email",
          body: email.trim(),
          href:
            readTextHref(textHrefs, "email") || `mailto:${email.trim()}`,
          email: true as const,
        }
      : null,
    hours?.trim()
      ? {
          label: "Hours",
          body: hours.trim(),
          href: readTextHref(textHrefs, "hours") || undefined,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item != null);

  const showSocial = hasSocialLinks(social);
  if (items.length === 0 && !showSocial) {
    return null;
  }

  return (
    <dl
      className="grid w-full min-w-[16rem] grid-cols-2 gap-x-6 gap-y-3 text-left md:w-[min(34rem,100%)] md:gap-x-10"
      data-footer-facts=""
      style={linkStyle}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--site-accent)]">
            {item.label}
          </dt>
          <dd
            data-footer-email={item.email ? "" : undefined}
            className={`mt-1 break-words text-[var(--site-secondary)]/70 ${
              item.email ? "break-normal [overflow-wrap:anywhere]" : ""
            }`}
          >
            {item.href ? (
              <a
                href={item.href}
                className={`hover:text-[var(--site-secondary)] ${
                  item.email ? "break-normal [overflow-wrap:anywhere]" : "break-words"
                }`}
              >
                {item.email ? (
                  <EmailLine email={item.body} />
                ) : (
                  <RichCopy text={item.body} />
                )}
              </a>
            ) : item.email ? (
              <EmailLine email={item.body} />
            ) : (
              <RichCopy text={item.body} />
            )}
          </dd>
        </div>
      ))}
      {showSocial ? (
        <div className="col-span-2 min-w-0 text-left">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--site-accent)]">
            Social
          </dt>
          <dd className="mt-1">
            <SocialLinksList social={social} align="left" />
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

export function FooterSection({
  id,
  variant = "basic",
  props,
}: SectionComponentProps<FooterSectionConfig>) {
  const year = new Date().getFullYear();
  const brandName = props.brandName ?? props.tagline;
  const copyright =
    props.copyright?.trim() ||
    (brandName ? `© ${brandName}` : `© ${year}`);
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
  const padY = sectionPadYRem(props.sectionHeight ?? 1);
  const split = variant === "mega-columns";
  const brandOffsetX = normalizeOffset(props.brandOffsetX, split ? 14 : 50);
  const brandOffsetY = normalizeOffset(props.brandOffsetY, split ? 38 : 22);
  const factsOffsetX = normalizeOffset(props.textOffsetX, split ? 78 : 50);
  const factsOffsetY = normalizeOffset(props.textOffsetY, split ? 52 : 68);
  const facts = (
    <FooterFacts
      address={props.address}
      phone={props.phone}
      email={props.email}
      hours={props.hours}
      social={props.social}
      linkStyle={linkStyle}
      textHrefs={props.textHrefs}
    />
  );

  const brandBlock = (
    <>
      {brandName ? (
        <p
          className="font-semibold break-words text-[var(--site-accent)]"
          style={brandStyle}
        >
          <RichCopy
            text={brandName}
            href={readTextHref(props.textHrefs, "brandName")}
          />
        </p>
      ) : null}
      {props.tagline && brandName !== props.tagline ? (
        <p
          className="mt-3 break-words text-pretty text-[var(--site-secondary)]/65 sm:mt-4"
          style={linkStyle}
        >
          <RichCopy
            text={props.tagline}
            href={readTextHref(props.textHrefs, "tagline")}
          />
        </p>
      ) : null}
    </>
  );

  return (
    <footer id={id} className="border-t border-[var(--site-secondary)]/15 bg-[var(--site-primary)]">
      <div
        className={`site-footer-stage ${mitSectionXPad}`}
        style={{
          paddingTop: padY,
          paddingBottom: padY,
          minHeight: footerStageMinRem(props.sectionHeight),
        }}
      >
        <CopyPlacement
          overlay
          className="site-place-free"
          offsetX={brandOffsetX}
          offsetY={brandOffsetY}
        >
          {brandBlock}
        </CopyPlacement>
        {facts ? (
          <CopyPlacement
            overlay
            className="site-place-free text-left"
            offsetX={factsOffsetX}
            offsetY={factsOffsetY}
          >
            {facts}
          </CopyPlacement>
        ) : null}
      </div>
      <div className={`site-rail mx-auto ${mitSectionXPad} pb-5 sm:pb-6`}>
        <p className="border-t border-[var(--site-secondary)]/15 pt-4 text-sm break-words text-[var(--site-secondary)]/55">
          <RichCopy
            text={copyright}
            href={readTextHref(props.textHrefs, "copyright")}
          />
        </p>
      </div>
    </footer>
  );
}
