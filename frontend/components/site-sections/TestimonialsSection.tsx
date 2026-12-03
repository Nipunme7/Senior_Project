import type { TestimonialsSectionConfig } from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import { mitCard, sectionPadProps } from "@/components/site-sections/mit-ui";
import {
  SectionIntro,
  normalizeSectionTextAlign,
} from "@/components/site-sections/SectionIntro";

/**
 * Ported from HyperUI testimonials (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/testimonials
 */

export function TestimonialsSection({
  id,
  variant,
  props,
}: SectionComponentProps<TestimonialsSectionConfig>) {
  const heading = props.heading ?? "Testimonials";
  const subheading = props.subheading?.trim() ?? "";
  const align = normalizeSectionTextAlign(props.textAlign, "center");
  const pad = sectionPadProps(props.sectionHeight);
  const items = props.items ?? [];
  const intro = (
    <SectionIntro
      heading={heading}
      subheading={subheading}
      align={align}
      typography={props}
    />
  );

  if (items.length === 0) {
    return null;
  }

  if (variant === "featured-quote") {
    const featured = items[0];
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          {intro}
          <figure className="mx-auto max-w-2xl text-center">
            <svg
              aria-hidden
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="mx-auto size-8 text-[var(--site-accent)]"
            >
              <path d="M7.17 6.17A5.5 5.5 0 0 0 3 11.5V18a1 1 0 0 0 1 1h6.5a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H6.06a3.5 3.5 0 0 1 2.35-2.79 1 1 0 1 0-.62-1.9Zm10 0A5.5 5.5 0 0 0 13 11.5V18a1 1 0 0 0 1 1h6.5a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1h-4.44a3.5 3.5 0 0 1 2.35-2.79 1 1 0 1 0-.62-1.9Z" />
            </svg>
            <blockquote className="mt-4">
              <p className="text-lg font-medium break-words text-pretty text-[var(--site-secondary)] sm:text-2xl">
                “{featured.quote}”
              </p>
            </blockquote>
            <figcaption className="mt-6">
              <p className="text-sm font-medium break-words text-[var(--site-secondary)]">
                {featured.name}
              </p>
              {featured.role ? (
                <p className="text-sm break-words text-[var(--site-secondary)]/55">
                  {featured.role}
                </p>
              ) : null}
            </figcaption>
          </figure>
        </div>
      </section>
    );
  }

  // HyperUI grid of quotes 3-up
  return (
    <section id={id} className="bg-[var(--site-primary)]">
      <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
        {intro}
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.name} className={`flex flex-col ${mitCard}`}>
              <blockquote className="flex-1 text-sm break-words text-[var(--site-secondary)]/70">
                “{item.quote}”
              </blockquote>
              <div className="mt-6">
                <p className="text-sm font-medium break-words text-[var(--site-secondary)]">
                  {item.name}
                </p>
                {item.role ? (
                  <p className="text-xs break-words text-[var(--site-secondary)]/55">
                    {item.role}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
