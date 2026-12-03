export function SectionHeading({
  kicker,
  heading,
  align = "center",
}: {
  kicker: string;
  heading: string;
  align?: "center" | "left";
}) {
  return (
    <div className={`mb-8 ${align === "center" ? "mx-auto max-w-lg text-center" : "max-w-2xl"}`}>
      <p className="text-sm font-medium text-[var(--site-accent)]">{kicker}</p>
      <h2 className="mt-2 text-3xl font-bold text-[var(--site-secondary)] sm:text-4xl">{heading}</h2>
    </div>
  );
}
