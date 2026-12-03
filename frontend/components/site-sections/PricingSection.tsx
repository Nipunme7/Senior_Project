import type { PricingSectionConfig } from "@/lib/types/website-config";
import type { SectionComponentProps } from "@/components/site-sections/section-props";
import { mitBtnPrimary, sectionPadProps } from "@/components/site-sections/mit-ui";
import {
  SectionIntro,
  normalizeSectionTextAlign,
} from "@/components/site-sections/SectionIntro";

/**
 * Ported from HyperUI marketing pricing (MIT — Mark Mead).
 * https://github.com/markmead/hyperui — public/examples/marketing/pricing/1.html
 */

function CheckIcon() {
  return (
    <svg
      aria-hidden
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.5"
      stroke="currentColor"
      className="size-5 shrink-0 text-[var(--site-accent)]"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

export function PricingSection({
  id,
  variant,
  props,
}: SectionComponentProps<PricingSectionConfig>) {
  const heading = props.heading ?? "Pricing";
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

  if (variant === "simple-list") {
    return (
      <section id={id} className="bg-[var(--site-primary)]">
        <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
          {intro}
          <ul className="divide-y divide-[var(--site-secondary)]/15 border-y border-[var(--site-secondary)]/15">
            {items.map((item) => (
              <li
                key={item.name}
                className="flex items-baseline justify-between gap-4 py-5 sm:gap-6 sm:py-6"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-medium break-words text-[var(--site-secondary)]">
                    {item.name}
                  </h3>
                  {item.description ? (
                    <p className="mt-1 text-sm break-words text-[var(--site-secondary)]/70">
                      {item.description}
                    </p>
                  ) : null}
                </div>
                <p className="shrink-0 text-sm font-medium text-[var(--site-accent)]">
                  {item.price}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  const gridCols =
    items.length >= 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2";

  return (
    <section id={id} className="bg-[var(--site-primary)]">
      <div className={`site-rail mx-auto ${pad.className}`} style={pad.style}>
        {intro}
        <div className={`grid gap-5 md:gap-8 ${gridCols}`}>
          {items.map((item, index) => {
            const highlighted = index === 0 || items.length === 1;
            return (
              <div
                key={item.name}
                className={`flex min-w-0 flex-col rounded-2xl border p-6 shadow-xs sm:px-8 lg:p-10 ${
                  highlighted
                    ? "border-[var(--site-accent)] ring-1 ring-[var(--site-accent)]"
                    : "border-[var(--site-secondary)]/15"
                }`}
              >
                <div className="text-center">
                  <h3 className="text-lg font-medium break-words text-[var(--site-secondary)]">
                    {item.name}
                    <span className="sr-only"> Plan</span>
                  </h3>
                  <p className="mt-2 sm:mt-4">
                    <strong className="text-3xl font-bold text-[var(--site-secondary)] sm:text-4xl">
                      {item.price}
                    </strong>
                  </p>
                  {item.description ? (
                    <p className="mt-2 text-sm break-words text-[var(--site-secondary)]/70">
                      {item.description}
                    </p>
                  ) : null}
                </div>
                {item.features && item.features.length > 0 ? (
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {item.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <CheckIcon />
                        <span className="min-w-0 break-words text-[var(--site-secondary)]/70">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex-1" />
                )}
                <a
                  href="#contact_01"
                  className={`${mitBtnPrimary} mt-8 flex w-full rounded-full`}
                >
                  Get Started
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
