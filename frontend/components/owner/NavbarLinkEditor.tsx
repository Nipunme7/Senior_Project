"use client";

import {
  DEFAULT_NAV_LINKS,
  PAGE_DESTINATIONS,
  type EditableNavLink,
  type NavLinkMode,
} from "@/lib/owner/guided-beats";

interface NavbarLinkEditorProps {
  brandName: string;
  links: EditableNavLink[];
  onLinksChange: (links: EditableNavLink[]) => void;
}

/**
 * Users never type URLs. “Another page” means we create a guided page
 * (Offer / Story / Visit) and wire the menu automatically.
 */
export function NavbarLinkEditor({
  brandName,
  links,
  onLinksChange,
}: NavbarLinkEditorProps) {
  function updateLink(index: number, patch: Partial<EditableNavLink>) {
    onLinksChange(
      links.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    );
  }

  function setMode(index: number, mode: NavLinkMode) {
    const current = links[index];
    if (mode === "scroll") {
      updateLink(index, { mode: "scroll", target: "hero" });
      return;
    }
    const dest =
      PAGE_DESTINATIONS.find((item) => item.type === current?.target) ??
      PAGE_DESTINATIONS[2];
    updateLink(index, {
      mode: "page",
      target: dest.type,
      label:
        !current?.label || current.label === "Link" || current.label === "Explore"
          ? dest.defaultButton
          : current.label,
    });
  }

  function moveLink(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= links.length) return;
    const next = [...links];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    onLinksChange(next);
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#0f766e]">
          Navbar
        </p>
        <h2 className="owner-heading mt-1 text-2xl">Top menu</h2>
        <p className="mt-2 max-w-xl text-sm text-[#475569]">
          Brand: <strong>{brandName || "your business"}</strong>. Start with{" "}
          <strong>Home</strong>, then add menu buttons for sections you create
          in studio (Offer, Story, Visit, and so on). The solid right-side
          button follows your Visit/contact link when you add one.
        </p>
      </div>

      <div className="space-y-4">
        {links.map((link, index) => (
          <div
            key={`nav-link-${index}`}
            className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                Button {index + 1}
              </p>
              {links.length > 1 ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] disabled:opacity-40"
                    disabled={index === 0}
                    aria-label={`Move ${link.label || "button"} earlier`}
                    onClick={() => moveLink(index, -1)}
                  >
                    ↑ Move up
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] disabled:opacity-40"
                    disabled={index === links.length - 1}
                    aria-label={`Move ${link.label || "button"} later`}
                    onClick={() => moveLink(index, 1)}
                  >
                    ↓ Move down
                  </button>
                </div>
              ) : null}
            </div>
            <label className="owner-label">
              Button name
              <input
                className="owner-input"
                value={link.label}
                placeholder="e.g. Offer, Story, Visit"
                onChange={(event) =>
                  updateLink(index, { label: event.target.value })
                }
              />
            </label>

            <div>
              <p className="mb-2 text-sm font-medium text-[#0f172a]">
                When someone taps it…
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                    link.mode === "scroll"
                      ? "border-[#0f766e] bg-[#f0fdfa] text-[#0f766e]"
                      : "border-[#e2e8f0] text-[#475569] hover:border-[#cbd5e1]"
                  }`}
                  onClick={() => setMode(index, "scroll")}
                >
                  <span className="block font-semibold">Front of site</span>
                  <span className="mt-1 block text-xs opacity-80">
                    Scroll up to the big hero
                  </span>
                </button>
                <button
                  type="button"
                  className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                    link.mode === "page"
                      ? "border-[#0f766e] bg-[#f0fdfa] text-[#0f766e]"
                      : "border-[#e2e8f0] text-[#475569] hover:border-[#cbd5e1]"
                  }`}
                  onClick={() => setMode(index, "page")}
                >
                  <span className="block font-semibold">Section below</span>
                  <span className="mt-1 block text-xs opacity-80">
                    We add Offer / Story / Visit further down this same site
                  </span>
                </button>
              </div>
            </div>

            {link.mode === "page" ? (
              <div>
                <p className="mb-2 text-sm font-medium text-[#0f172a]">
                  Which section should we add below?
                </p>
                <div className="grid gap-2">
                  {PAGE_DESTINATIONS.map((dest) => {
                    const selected = link.target === dest.type;
                    return (
                      <button
                        key={dest.type}
                        type="button"
                        className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                          selected
                            ? "border-[#0f766e] bg-[#f0fdfa] text-[#0f766e]"
                            : "border-[#e2e8f0] text-[#475569] hover:border-[#cbd5e1]"
                        }`}
                        onClick={() =>
                          updateLink(index, {
                            target: dest.type,
                            label:
                              !link.label ||
                              PAGE_DESTINATIONS.some(
                                (item) => item.defaultButton === link.label,
                              )
                                ? dest.defaultButton
                                : link.label,
                          })
                        }
                      >
                        <span className="font-semibold">{dest.label}</span>
                        <span className="mt-0.5 block text-xs opacity-80">
                          {dest.blurb}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-[#64748b]">
                  Still one website — that section sits below the hero. We’ll
                  open it in the studio next.
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#64748b]">
                Scrolls to the main front section on this same site.
              </p>
            )}

            {links.length > 1 ? (
              <button
                type="button"
                className="text-sm text-[#b45309] hover:underline"
                onClick={() =>
                  onLinksChange(links.filter((_, i) => i !== index))
                }
              >
                Remove this button
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="owner-btn-ghost"
          onClick={() =>
            onLinksChange([
              ...links,
              { label: "Offer", mode: "page", target: "services" },
            ])
          }
        >
          Add menu button
        </button>
        <button
          type="button"
          className="owner-btn-ghost"
          onClick={() => onLinksChange(DEFAULT_NAV_LINKS)}
        >
          Reset to simple defaults
        </button>
      </div>
    </div>
  );
}
