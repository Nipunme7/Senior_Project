import type { ContactSectionConfig } from "@/lib/types/website-config";
import { firstImage } from "@/lib/media";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import {
  SocialLinksList,
  hasSocialLinks,
} from "@/components/site-sections/SocialLinksList";
import { mitBtnPrimary, sectionPadProps } from "@/components/site-sections/mit-ui";
import { CopyPlacement } from "@/components/site-sections/CopyPlacement";
import {
  SectionIntro,
  normalizeSectionTextAlign,
} from "@/components/site-sections/SectionIntro";
import { normalizeOffset } from "@/lib/fonts/site-fonts";
import { ResponsiveSectionImage } from "@/components/site-sections/ResponsiveSectionImage";
import { LinkedMedia, LinkedText, RichCopy } from "@/components/site-sections/LinkedText";
import { readTextHref } from "@/lib/sites/text-hrefs";

/**
 * Ported from HyperUI contact-forms (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/contact-forms
 * When media is present (story "extra" beat), show a full photo beside details.
 */

function ContactDetails({
  address,
  phone,
  email,
  hours,
  social,
  textHrefs,
}: {
  address?: string;
  phone?: string;
  email?: string;
  hours?: string;
  social?: ContactSectionConfig["props"]["social"];
  textHrefs?: Record<string, string>;
}) {
  return (
    <dl className="min-w-0 space-y-4 text-sm sm:text-base">
      {address ? (
        <div className="min-w-0">
          <dt className="font-medium text-[var(--site-secondary)]">Address</dt>
          <dd className="mt-1 whitespace-pre-line break-words text-[var(--site-secondary)]/70">
            <RichCopy
              text={address}
              href={readTextHref(textHrefs, "address")}
            />
          </dd>
        </div>
      ) : null}
      {phone ? (
        <div className="min-w-0">
          <dt className="font-medium text-[var(--site-secondary)]">Phone</dt>
          <dd className="mt-0.5">
            <a
              href={readTextHref(textHrefs, "phone") || `tel:${phone}`}
              className="inline-flex min-h-10 items-center break-all text-[var(--site-secondary)]/70 hover:text-[var(--site-accent)]"
            >
              {phone}
            </a>
          </dd>
        </div>
      ) : null}
      {email ? (
        <div className="min-w-0">
          <dt className="font-medium text-[var(--site-secondary)]">Email</dt>
          <dd className="mt-0.5">
            <a
              href={readTextHref(textHrefs, "email") || `mailto:${email}`}
              className="inline-flex min-h-10 items-center break-all text-[var(--site-secondary)]/70 hover:text-[var(--site-accent)]"
            >
              {email}
            </a>
          </dd>
        </div>
      ) : null}
      {hours ? (
        <div className="min-w-0">
          <dt className="font-medium text-[var(--site-secondary)]">Hours</dt>
          <dd className="mt-1 whitespace-pre-line break-words text-[var(--site-secondary)]/70">
            <RichCopy text={hours} href={readTextHref(textHrefs, "hours")} />
          </dd>
        </div>
      ) : null}
      {hasSocialLinks(social) ? (
        <div className="min-w-0">
          <dt className="mb-2 font-medium text-[var(--site-secondary)]">Social</dt>
          <dd>
            <SocialLinksList social={social} />
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

function ContactFormChrome({ email, id }: { email?: string; id: string }) {
  return (
    <form
      action={email ? `mailto:${email}` : undefined}
      className="mx-auto w-full max-w-md space-y-4 rounded-lg border border-[var(--site-secondary)]/25 bg-[var(--site-secondary)]/10 p-5 sm:p-6"
    >
      <div>
        <label className="block text-sm font-medium text-[var(--site-secondary)]" htmlFor={`${id}-name`}>
          Name
        </label>
        <input
          className="mt-1 min-h-11 w-full rounded-lg border border-[var(--site-secondary)]/25 bg-transparent px-3 py-2 text-base text-[var(--site-secondary)] focus:border-[var(--site-accent)] focus:outline-none"
          id={`${id}-name`}
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-[var(--site-secondary)]" htmlFor={`${id}-email`}>
          Email
        </label>
        <input
          className="mt-1 min-h-11 w-full rounded-lg border border-[var(--site-secondary)]/25 bg-transparent px-3 py-2 text-base text-[var(--site-secondary)] focus:border-[var(--site-accent)] focus:outline-none"
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Your email"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-[var(--site-secondary)]" htmlFor={`${id}-message`}>
          Message
        </label>
        <textarea
          className="mt-1 w-full resize-none rounded-lg border border-[var(--site-secondary)]/25 bg-transparent px-3 py-2 text-base text-[var(--site-secondary)] focus:border-[var(--site-accent)] focus:outline-none"
          id={`${id}-message`}
          name="message"
          rows={4}
          placeholder="Your message"
        />
      </div>
      {email ? (
        <button type="submit" className={`${mitBtnPrimary} flex w-full`}>
          Send Message
        </button>
      ) : (
        <p className="text-sm text-[var(--site-secondary)]/55">Add an email to enable the contact form.</p>
      )}
    </form>
  );
}

export function ContactSection({
  id,
  variant,
  props,
  media,
  mobileMedia = [],
}: SectionComponentProps<ContactSectionConfig>) {
  const heading = props.heading ?? "Contact";
  const subheading = props.subheading?.trim() ?? "";
  const align = normalizeSectionTextAlign(props.textAlign, "left");
  const pad = sectionPadProps(props.sectionHeight);
  const image = firstImage(media);
  const mobileImage = firstImage(mobileMedia) ?? undefined;
  const offsetX = normalizeOffset(props.textOffsetX, 50);
  const offsetY = normalizeOffset(props.textOffsetY, 50);
  const intro = (
    <SectionIntro
      heading={heading}
      subheading={subheading}
      align={align}
      className="mb-0"
      typography={props}
      nested
    />
  );
  const visitCopy = (
    <CopyPlacement
      overlay={false}
      offsetX={offsetX}
      offsetY={offsetY}
    >
      {intro}
      <div className="mt-6 sm:mt-8">
        <ContactDetails
          address={props.address}
          phone={props.phone}
          email={props.email}
          hours={props.hours}
          social={props.social}
          textHrefs={props.textHrefs}
        />
      </div>
    </CopyPlacement>
  );

  // Story "extra / visit" beat: photo + details (winery / Everest style split).
  if (image && (variant === "split" || variant === "simple" || variant === "map-right")) {
    return (
      <section id={id} className="overflow-visible bg-[var(--site-primary)]">
        <div
          className={`site-rail site-rail--wide relative mx-auto overflow-visible ${pad.className}`}
          style={pad.style}
        >
          <div className="relative overflow-visible">
            <div className="pointer-events-none mb-8 md:absolute md:inset-y-0 md:right-0 md:mb-0 md:w-1/2">
              <div className="pointer-events-auto h-full">
                <LinkedMedia href={props.imageHref}>
                <ResponsiveSectionImage
                  desktop={image}
                  mobile={mobileImage}
                  fit="contain"
                  positionClass="object-center"
                  containClassName="h-auto w-full rounded-lg object-contain md:h-full"
                />
                </LinkedMedia>
              </div>
            </div>
            <div className="relative z-10 min-h-[12rem] overflow-visible">
              {visitCopy}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "map-right") {
    return (
      <section id={id} className="overflow-visible bg-[var(--site-primary)]">
        <div
          className={`site-rail site-rail--wide mx-auto overflow-visible ${pad.className}`}
          style={pad.style}
        >
          <div className="grid gap-8 overflow-visible md:grid-cols-2 md:gap-12">
            {visitCopy}
            {props.mapEmbedUrl ? (
              <iframe
                title="Location map"
                src={props.mapEmbedUrl}
                className="min-h-[240px] w-full rounded-lg border-0 bg-[var(--site-secondary)]/10 sm:min-h-[320px]"
                loading="lazy"
              />
            ) : (
              <ContactFormChrome email={props.email} id={id} />
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id={id} className="overflow-visible bg-[var(--site-primary)]">
      <div
        className={`site-rail site-rail--wide mx-auto overflow-visible ${pad.className}`}
        style={pad.style}
      >
        <div className="overflow-visible">
          {visitCopy}
        </div>
        <div className="mx-auto mt-8 grid max-w-4xl gap-8 md:grid-cols-1 md:gap-10">
          <ContactFormChrome email={props.email} id={id} />
        </div>
      </div>
    </section>
  );
}
