import { Fragment, type ReactNode } from "react";
import {
  normalizeOwnerHref,
  parseInlineLinks,
  type InlineCopyPart,
} from "@/lib/sites/text-hrefs";

function Anchor({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      className={`underline-offset-[0.18em] transition hover:underline ${className}`.trim()}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </a>
  );
}

/** Wraps copy in an <a> only when the owner set a href. Never raw HTML. */
export function LinkedText({
  href,
  className = "",
  children,
}: {
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const safe = normalizeOwnerHref(href);
  if (!safe) return <>{children}</>;
  return (
    <Anchor href={safe} className={className}>
      {children}
    </Anchor>
  );
}

function CopyRun({
  part,
  className,
}: {
  part: InlineCopyPart;
  className: string;
}) {
  let node: ReactNode = part.text;
  if (part.italic) node = <em>{node}</em>;
  if (part.underline) node = <span className="underline">{node}</span>;
  if (part.href) {
    node = (
      <Anchor href={part.href} className={className}>
        {node}
      </Anchor>
    );
  }
  return node;
}

/**
 * Renders `[label](url)`, *italic*, and __underline__ runs. Optional whole-line
 * href applies only when the line has no word-level marks.
 */
export function RichCopy({
  text,
  href,
  className = "",
}: {
  text: string;
  href?: string;
  className?: string;
}) {
  const parts = parseInlineLinks(text);
  const hasMarks = parts.some(
    (part) => part.href || part.italic || part.underline,
  );
  if (!hasMarks) {
    return (
      <LinkedText href={href} className={className}>
        {text}
      </LinkedText>
    );
  }
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={`${part.text}-${index}`}>
          <CopyRun part={part} className={className} />
        </Fragment>
      ))}
    </>
  );
}

/** Photo / media click-through. Empty href leaves the image unlinked. */
export function LinkedMedia({
  href,
  className = "",
  label = "Open photo link",
  children,
}: {
  href?: string;
  className?: string;
  label?: string;
  children: ReactNode;
}) {
  const safe = normalizeOwnerHref(href);
  if (!safe) return <>{children}</>;
  const external = /^https?:\/\//i.test(safe);
  return (
    <a
      href={safe}
      aria-label={label}
      className={`block ${className}`.trim()}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      onClick={(event) => event.stopPropagation()}
    >
      {children}
    </a>
  );
}
