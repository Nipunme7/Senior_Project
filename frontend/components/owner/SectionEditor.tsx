"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  applyPropsPatch,
  clearPhoneOverrides,
  hasPhoneOverrides,
  sectionForDevice,
} from "@/lib/sites/mobile-overrides";
import {
  MEDIA_SECTION_TYPES,
  PROTECTED_SECTION_TYPES,
  sectionDisplayName,
  sectionLabel,
  toggleMediaId,
  variantsForSection,
} from "@/lib/sites/section-edit";
import {
  editableNavFromHref,
  hrefFromNavLink,
  MENU_LINK_DESTINATIONS,
  type EditableNavLink,
} from "@/lib/owner/guided-beats";
import type {
  MediaAsset,
  NavLink,
  SectionType,
  SiteSection,
  SocialLinks,
  TestimonialItem,
} from "@/lib/types/website-config";
import { SOCIAL_ENTRIES } from "@/components/site-sections/SocialLinksList";
import {
  SITE_FONTS,
  fontIdFromLegacyStyle,
  TEXT_SIZE_SCALE_MAX,
  normalizeOffset,
  normalizeSizeScale,
  normalizeSiteFontId,
  normalizeTextSizeScale,
} from "@/lib/fonts/site-fonts";
import {
  IMAGE_SIZE_SCALE_MAX,
  normalizeImageSize,
} from "@/lib/media/image-fit";
import { normalizeSectionHeight } from "@/components/site-sections/mit-ui";
import {
  bodyFromParagraphs,
  paragraphsFromProps,
} from "@/lib/sites/section-copy";
import {
  TextColorPicker,
  type ThemeColorSwatches,
} from "@/components/owner/TextColorPicker";
import type { PreviewDeviceId } from "@/lib/preview/preview-viewport";

interface SectionEditorProps {
  section: SiteSection;
  mediaById: Record<string, MediaAsset>;
  /** Active preview device in the studio toolbar (desktop/laptop/tablet/mobile). */
  previewDevice?: PreviewDeviceId;
  /** Active whole-site template — limits variant sub-designs. */
  templateId?: string | null;
  /** Brand colors for text-color swatches in typography controls. */
  themeColors?: ThemeColorSwatches;
  /** Sections already on the site — menu “Goes to” lists these by owner title. */
  presentSections?: SiteSection[];
  saving?: boolean;
  onCancel: () => void;
  onSave: (section: SiteSection) => void | Promise<void>;
  /** Remove this section from the site (addable sections only). */
  onDelete?: () => void | Promise<void>;
  canDelete?: boolean;
  /** Fires on every local edit so the live preview can update immediately. */
  onDraftChange?: (section: SiteSection) => void;
  /** Guided tips / questions for this section. */
  aiTips?: string[];
  /** Rewrite only this section’s copy with AI. */
  onRewriteWithAi?: () => void | Promise<void>;
  rewriting?: boolean;
  /** Upload photos; return new media IDs so this section can attach them. */
  onUploadFiles?: (files: File[]) => void | Promise<string[] | void>;
  uploading?: boolean;
  /**
   * AI phone focus: given a compressed data URL of the section photo,
   * return imagePosition (top/center/bottom). Does not rewrite pixels.
   */
  onRecommendPhoneFocus?: (input: {
    imageDataUrl: string;
    sectionType: string;
  }) => Promise<{
    imagePosition: "top" | "center" | "bottom";
    rationale?: string;
  }>;
}

/**
 * Local draft state is initialized from `section`.
 * Parent remounts with a new `key` when switching sections or after AI rewrite
 * so Save cannot write a stale pre-rewrite draft over the new copy.
 */
const DEFAULT_THEME_COLORS: ThemeColorSwatches = {
  primary: "#0f172a",
  secondary: "#F4EFE7",
  accent: "#0f766e",
};

export function SectionEditor({
  section,
  mediaById,
  previewDevice = "desktop",
  templateId = null,
  themeColors = DEFAULT_THEME_COLORS,
  presentSections,
  saving = false,
  onCancel,
  onSave,
  onDelete,
  canDelete = false,
  onDraftChange,
  aiTips = [],
  onRewriteWithAi,
  rewriting = false,
  onUploadFiles,
  uploading = false,
  onRecommendPhoneFocus,
}: SectionEditorProps) {
  const [draft, setDraft] = useState<SiteSection>(section);
  const [focusingPhone, setFocusingPhone] = useState(false);
  const [focusHint, setFocusHint] = useState<string | null>(null);
  const [focusError, setFocusError] = useState<string | null>(null);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const variants = variantsForSection(draft.type, templateId);
  const showMedia = MEDIA_SECTION_TYPES.has(draft.type);
  const multiMedia = draft.type === "gallery";
  const mediaIds = Object.keys(mediaById);

  const primaryImageUrl = (() => {
    for (const id of draft.mediaIds ?? []) {
      const asset = mediaById[id];
      if (asset?.type === "image" && asset.url) return asset.url;
    }
    return null;
  })();

  function commitDraft(next: SiteSection) {
    draftRef.current = next;
    setDraft(next);
    onDraftChange?.(next);
  }

  const phoneView = previewDevice === "mobile";
  // What the controls display: phone view shows phone-merged values; every
  // other device shows the shared props. Edits are routed by device below.
  const viewSection = sectionForDevice(draft, previewDevice);
  const phoneHasOverrides = hasPhoneOverrides(draft);

  /**
   * Device-aware edit:
   * - Phone: layout/size/position keys → mobileProps only (other views untouched).
   * - Tablet/laptop/desktop: → props only (phone overrides untouched).
   */
  function updateProps(patch: Record<string, unknown>) {
    commitDraft(applyPropsPatch(draftRef.current, patch, previewDevice));
  }

  async function runPhoneFocus() {
    if (!onRecommendPhoneFocus || !primaryImageUrl) return;
    setFocusingPhone(true);
    setFocusError(null);
    setFocusHint(null);
    try {
      const { imageUrlToCompressedDataUrl } = await import(
        "@/lib/preview/image-data-url"
      );
      const dataUrl = await imageUrlToCompressedDataUrl(primaryImageUrl);
      if (!dataUrl) {
        throw new Error("Could not read that photo for phone focus.");
      }
      const sectionType = draftRef.current.type;
      const result = await onRecommendPhoneFocus({
        imageDataUrl: dataUrl,
        sectionType,
      });
      // Parent update must stay outside any setState updater (React render ban).
      // AI phone focus is a phone-only framing — never move the desktop crop.
      commitDraft(
        applyPropsPatch(
          draftRef.current,
          { imagePosition: result.imagePosition },
          "mobile",
        ),
      );
      setFocusHint(
        result.rationale?.trim()
          ? `Phone focus: ${result.imagePosition} — ${result.rationale.trim()}`
          : `Phone focus set to ${result.imagePosition}.`,
      );
    } catch (err) {
      setFocusError(
        err instanceof Error ? err.message : "Could not set phone focus.",
      );
    } finally {
      setFocusingPhone(false);
    }
  }

  const canRename = !PROTECTED_SECTION_TYPES.has(draft.type);
  const isBlankStudio = isBlankStudioSection(draft);

  // Upgrade legacy / old blank layouts → custom page (hero-like fullscreen).
  useEffect(() => {
    const current = draftRef.current;
    const alreadyCustom =
      current.studioMode === "blank" &&
      current.type === "about" &&
      current.variant === "fullscreen-image";
    if (alreadyCustom) return;
    if (!isBlankStudioSection(current)) return;

    const titled =
      String((current.props as { heading?: string }).heading || "").trim() ||
      current.title?.trim() ||
      "Page";
    const body =
      current.type === "about"
        ? String((current.props as { body?: string }).body ?? "")
        : "";
    const fit =
      (current.props as { imageFit?: string }).imageFit === "contain"
        ? "contain"
        : "cover";
    const positionRaw = (current.props as { imagePosition?: string })
      .imagePosition;
    const position =
      positionRaw === "top" || positionRaw === "bottom" ? positionRaw : "center";

    commitDraft({
      id: current.id,
      type: "about",
      variant: "fullscreen-image",
      title: current.title,
      studioMode: "blank",
      mediaIds: current.mediaIds,
      mobileMediaIds: current.mobileMediaIds,
      props: {
        heading: titled,
        body,
        imageFit: fit,
        imagePosition: position,
        mediaVeil: "light",
      },
    } as SiteSection);
    // Only on mount / when opening this section.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedMediaIds = draft.mediaIds ?? [];
  const selectedAssets = selectedMediaIds
    .map((id) => mediaById[id])
    .filter(Boolean);
  const selectedMobileMediaIds = draft.mobileMediaIds ?? [];
  const selectedMobileAssets = selectedMobileMediaIds
    .map((id) => mediaById[id])
    .filter(Boolean);
  const isPhonePreview = previewDevice === "mobile";

  const desktopMediaBlock = (
    <div>
      <p className="owner-label">
        Desktop, laptop &amp; tablet {multiMedia ? "photos (multiple)" : "photo"}
      </p>
      <p className="mt-1 text-xs font-normal text-[#64748b]">
        Shown on desktop, laptop, and tablet (and on phone if no phone-only
        photo is selected).
      </p>
      {selectedAssets.length > 0 ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#99f6e4] bg-[#f0fdfa]">
          {selectedAssets[0]?.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedAssets[0].url}
              alt={selectedAssets[0].alt || "Selected"}
              className="aspect-[16/10] w-full bg-white object-contain"
            />
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center bg-slate-100 text-sm text-slate-500">
              Video on this page
            </div>
          )}
          <p className="px-3 py-2 text-xs font-medium text-[#0f766e]">
            Desktop, laptop &amp; tablet
            {selectedAssets.length > 1
              ? ` · ${selectedAssets.length} photos`
              : ""}
          </p>
        </div>
      ) : onUploadFiles ? (
        <label
          data-upload-button="desktop"
          className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#99f6e4] bg-[#f0fdfa] px-4 py-5 text-center transition hover:border-[#0f766e]"
        >
          <span className="text-sm font-medium text-[#0f766e]">
            {uploading ? "Uploading…" : "Add image"}
          </span>
          <span className="mt-1 text-xs text-[#64748b]">
            JPEG, PNG, WebP, or MP4
          </span>
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4"
            multiple={multiMedia}
            disabled={uploading || saving}
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (selected.length === 0 || !onUploadFiles) return;
              void (async () => {
                const uploaded = await onUploadFiles(selected);
                const ids = Array.isArray(uploaded)
                  ? uploaded.filter(Boolean)
                  : [];
                if (ids.length === 0) return;
                const current = draftRef.current;
                const nextIds = multiMedia
                  ? [...(current.mediaIds ?? []), ...ids]
                  : [ids[0]];
                commitDraft({
                  ...current,
                  mediaIds: nextIds,
                });
              })();
            }}
          />
        </label>
      ) : (
        <p className="mt-3 text-sm owner-muted-text">
          Tap a photo below to put it on this page.
        </p>
      )}
      {selectedAssets.length > 0 && onUploadFiles ? (
        <label
          data-upload-button="desktop"
          className="owner-btn-ghost mt-2 flex w-full cursor-pointer items-center justify-center !py-2 text-sm"
        >
          {uploading
            ? "Uploading…"
            : multiMedia
              ? "Upload more photos"
              : "Upload a different photo"}
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4"
            multiple={multiMedia}
            disabled={uploading || saving}
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (selected.length === 0 || !onUploadFiles) return;
              void (async () => {
                const uploaded = await onUploadFiles(selected);
                const ids = Array.isArray(uploaded)
                  ? uploaded.filter(Boolean)
                  : [];
                if (ids.length === 0) return;
                const current = draftRef.current;
                const nextIds = multiMedia
                  ? [...(current.mediaIds ?? []), ...ids]
                  : [ids[0]];
                commitDraft({
                  ...current,
                  mediaIds: nextIds,
                });
              })();
            }}
          />
        </label>
      ) : null}
      {mediaIds.length === 0 ? (
        <p className="mt-3 text-sm owner-muted-text">
          No photos on this draft yet — use Add image above.
        </p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {mediaIds.map((id) => {
            const asset = mediaById[id];
            const selected = (draft.mediaIds ?? []).includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    const current = draftRef.current;
                    commitDraft({
                      ...current,
                      mediaIds: toggleMediaId(current.mediaIds, id, {
                        multi: multiMedia,
                      }),
                    });
                  }}
                  className={`owner-choice w-full overflow-hidden p-0 ${
                    selected ? "owner-choice-selected" : ""
                  }`}
                >
                  {asset?.type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={asset.url}
                      alt={asset.alt || id}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-[10px] uppercase tracking-wider text-slate-500">
                      Video
                    </div>
                  )}
                  <p className="truncate px-2 py-1.5 text-left text-[11px] text-slate-600">
                    {selected ? "Desktop+ · " : "Tap to use · "}
                    {asset?.alt || id.slice(0, 8)}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const phoneMediaBlock = (
    <div
      className={
        isPhonePreview
          ? "rounded-xl border border-[#99f6e4] bg-[#f0fdfa]/60 p-3"
          : ""
      }
    >
      <p className="owner-label">
        Phone-only {multiMedia ? "photos" : "photo"} (optional)
      </p>
      <p className="mt-1 text-xs font-normal text-[#64748b]">
        Only shown on phones. Does not change tablet, laptop, or desktop
        {isPhonePreview ? " — you are editing Phone view." : "."}
      </p>
      {selectedMobileMediaIds.length > 0 ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#99f6e4] bg-white">
          {selectedMobileAssets[0]?.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedMobileAssets[0].url}
              alt={selectedMobileAssets[0].alt || "Phone photo"}
              className="aspect-[4/3] w-full bg-white object-contain"
            />
          ) : null}
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <p className="text-xs font-medium text-[#0f766e]">
              Phone only
              {selectedMobileMediaIds.length > 1
                ? ` · ${selectedMobileMediaIds.length} photos`
                : ""}
            </p>
            <button
              type="button"
              className="owner-btn-ghost !px-2 !py-1 text-xs"
              disabled={saving}
              onClick={() =>
                commitDraft({
                  ...draftRef.current,
                  mobileMediaIds: undefined,
                })
              }
            >
              Use same as desktop
            </button>
          </div>
        </div>
      ) : null}
      {onUploadFiles ? (
        <label
          data-upload-button="phone"
          className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#99f6e4] bg-white px-4 py-3 text-center transition hover:border-[#0f766e]"
        >
          <span className="text-xs font-medium text-[#0f766e]">
            {uploading ? "Uploading…" : "Upload phone-only photo"}
          </span>
          <span className="mt-0.5 text-[11px] text-[#64748b]">
            Portrait or square · keeps laptop, tablet &amp; desktop unchanged
          </span>
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={multiMedia}
            disabled={uploading || saving}
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (selected.length === 0 || !onUploadFiles) return;
              void (async () => {
                const uploaded = await onUploadFiles(selected);
                const ids = Array.isArray(uploaded)
                  ? uploaded.filter(Boolean)
                  : [];
                if (ids.length === 0) return;
                const current = draftRef.current;
                const nextMobileIds = multiMedia
                  ? [...(current.mobileMediaIds ?? []), ...ids]
                  : [ids[0]];
                commitDraft({
                  ...current,
                  mobileMediaIds: nextMobileIds,
                });
              })();
            }}
          />
        </label>
      ) : null}
      {mediaIds.length === 0 ? (
        <p className="mt-3 text-sm owner-muted-text">
          Upload a photo above to use it for phone only.
        </p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {mediaIds
            .filter((id) => mediaById[id]?.type === "image")
            .map((id) => {
              const asset = mediaById[id];
              const selected = (draft.mobileMediaIds ?? []).includes(id);
              return (
                <li key={`mobile-${id}`}>
                  <button
                    type="button"
                    onClick={() => {
                      const current = draftRef.current;
                      const nextMobile = multiMedia
                        ? toggleMediaId(current.mobileMediaIds, id, {
                            multi: true,
                          })
                        : (current.mobileMediaIds ?? [])[0] === id
                          ? []
                          : [id];
                      commitDraft({
                        ...current,
                        mobileMediaIds:
                          nextMobile.length > 0 ? nextMobile : undefined,
                      });
                    }}
                    className={`owner-choice w-full overflow-hidden p-0 ${
                      selected ? "owner-choice-selected" : ""
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.url}
                      alt={asset.alt || id}
                      className="aspect-[3/4] w-full object-cover"
                    />
                    <p className="truncate px-2 py-1.5 text-left text-[11px] text-slate-600">
                      {selected ? "Phone only · " : ""}
                      {asset?.alt || id.slice(0, 8)}
                    </p>
                  </button>
                </li>
              );
            })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-[#e2e8f0] px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#0f766e]">
          Edit section
        </p>
        <h2 className="owner-heading mt-1 text-xl">
          {sectionDisplayName(draft)}
        </h2>
        {isBlankStudio ? (
          <p className="mt-0.5 text-[11px] text-[#94a3b8]">Custom page</p>
        ) : null}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {phoneView ? (
          <div
            data-editor-device-banner="phone"
            className="rounded-xl border border-[#99f6e4] bg-[#f0fdfa] p-3"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f766e]">
              Editing Phone view
            </p>
            <p className="mt-1 text-xs text-[#134e4a]">
              Position, size, font, color and photo-framing changes apply to{" "}
              <strong>phones only</strong>. Tablet, laptop and desktop stay
              exactly as they are. Wording is shared by every device.
            </p>
            {phoneHasOverrides ? (
              <button
                type="button"
                className="owner-btn-ghost mt-2 !py-1.5 text-xs"
                disabled={saving}
                onClick={() => commitDraft(clearPhoneOverrides(draftRef.current))}
              >
                Reset phone layout to match desktop
              </button>
            ) : (
              <p className="mt-2 text-[11px] text-[#0f766e]">
                Phone currently matches desktop — change anything below to give
                phones their own layout.
              </p>
            )}
          </div>
        ) : (
          <div
            data-editor-device-banner="shared"
            className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#475569]">
              Editing Tablet · Laptop · Desktop
            </p>
            <p className="mt-1 text-xs text-[#64748b]">
              Changes here do not touch the phone layout
              {phoneHasOverrides
                ? " — this page has its own phone-only layout (switch to Phone to edit it)."
                : ". Switch to Phone to give phones a different layout."}
            </p>
          </div>
        )}
        {canRename ? (
          <label className="owner-label">
            Section name
            <input
              className="owner-input mt-2"
              value={draft.title ?? ""}
              placeholder="e.g. Wines, Our story"
              onChange={(event) =>
                commitDraft({
                  ...draftRef.current,
                  title: event.target.value,
                })
              }
              onBlur={(event) => {
                const nextTitle = event.target.value.trim();
                commitDraft({
                  ...draftRef.current,
                  title: nextTitle || undefined,
                });
              }}
            />
            <span className="mt-1 block text-xs font-normal text-[#64748b]">
              Menu / tab name — separate from the heading on the photo.
            </span>
          </label>
        ) : null}
        {!isBlankStudio && (onRewriteWithAi || aiTips.length > 0) ? (
          <div className="rounded-xl border border-[#99f6e4] bg-[#f0fdfa] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f766e]">
              AI for this section
            </p>
            {aiTips.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-[#134e4a]">
                {aiTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[#134e4a]">
                Rewrite the wording for this page only — photos stay put.
              </p>
            )}
            {onRewriteWithAi ? (
              <button
                type="button"
                className="owner-btn-primary mt-3 w-full !py-2 text-sm"
                disabled={rewriting || saving}
                onClick={() => void onRewriteWithAi()}
              >
                {rewriting ? "Rewriting…" : "Rewrite this section with AI"}
              </button>
            ) : null}
          </div>
        ) : null}

        {!isBlankStudio ? (
          <label className="owner-label">
            Variant
            <select
              value={draft.variant}
              onChange={(event) =>
                commitDraft({
                  ...draft,
                  variant: event.target.value,
                } as SiteSection)
              }
              className="owner-input mt-2"
            >
              {variants.map((variant) => (
                <option key={variant} value={variant}>
                  {variant}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {/* Photos sit after Section name / Variant and above the text and
            style sliders: easy to find, but not pinned above the basics. */}
        {showMedia ? (
          <div
            data-editor-photos=""
            className="space-y-5 rounded-xl border border-[#e2e8f0] p-3"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f766e]">
              Photos
            </p>
            {isPhonePreview ? (
              <>
                {phoneMediaBlock}
                <div className="border-t border-[#e2e8f0] pt-4">
                  {desktopMediaBlock}
                </div>
              </>
            ) : (
              <>
                {desktopMediaBlock}
                <div className="border-t border-[#e2e8f0] pt-4">
                  {phoneMediaBlock}
                </div>
              </>
            )}
          </div>
        ) : null}

        {isBlankStudio ? (
          <CustomPageFields
            section={viewSection}
            themeColors={themeColors}
            onChangeProps={updateProps}
            onAutoPhoneFocus={
              onRecommendPhoneFocus && primaryImageUrl
                ? () => void runPhoneFocus()
                : undefined
            }
            focusingPhone={focusingPhone}
            focusHint={focusHint}
            focusError={focusError}
          />
        ) : (
          <PropFields
            section={viewSection}
            themeColors={themeColors}
            presentSections={presentSections}
            onChangeProps={updateProps}
            onReplace={commitDraft}
            onAutoPhoneFocus={
              onRecommendPhoneFocus && primaryImageUrl
                ? () => void runPhoneFocus()
                : undefined
            }
            focusingPhone={focusingPhone}
            focusHint={focusHint}
            focusError={focusError}
          />
        )}

      </div>

      <div className="space-y-2 border-t border-[#e2e8f0] px-4 py-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="owner-btn-ghost flex-1 !py-2"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(draft)}
            className="owner-btn-primary flex-1 !py-2"
          >
            {saving ? "Saving…" : "Save section"}
          </button>
        </div>
        {canDelete && onDelete ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void onDelete()}
            className="w-full rounded-md border border-[#fecaca] px-3 py-2 text-sm text-[#b91c1c] hover:bg-[#fef2f2] disabled:opacity-50"
          >
            Delete this section
          </button>
        ) : null}
      </div>
    </div>
  );
}

function isLegacyBlankServices(section: SiteSection): boolean {
  if (section.type !== "services") return false;
  if (section.studioMode === "blank") return true;
  const items = (section.props as { items?: unknown[] }).items;
  return (
    Array.isArray(items) &&
    items.length === 0 &&
    Boolean(section.title?.trim())
  );
}

function isBlankStudioSection(section: SiteSection): boolean {
  if (section.studioMode === "blank") return true;
  return isLegacyBlankServices(section);
}

function SliderField({
  label,
  value,
  min,
  max,
  onChange,
  leftHint,
  rightHint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  leftHint?: string;
  rightHint?: string;
}) {
  return (
    <label className="owner-label block">
      <span className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <span className="text-[11px] font-medium text-[#0f766e]">{value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-[#0f766e]"
      />
      {leftHint || rightHint ? (
        <span className="mt-1 flex justify-between text-[10px] font-normal text-[#94a3b8]">
          <span>{leftHint}</span>
          <span>{rightHint}</span>
        </span>
      ) : null}
    </label>
  );
}

function FontSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="owner-label">
      {label}
      <select
        className="owner-input mt-2"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {SITE_FONTS.map((font) => (
          <option key={font.id} value={font.id}>
            {font.label}
            {font.kind === "script"
              ? " · script"
              : font.kind === "display"
                ? " · display"
                : font.kind === "serif"
                  ? " · serif"
                  : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

function AlignChoice({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value?: string;
  fallback: "left" | "center" | "right";
  onChange: (value: "left" | "center" | "right") => void;
}) {
  const current =
    value === "left" || value === "center" || value === "right"
      ? value
      : fallback;
  return (
    <ChoiceRow
      label={label}
      value={current}
      options={[
        { id: "left", title: "Left" },
        { id: "center", title: "Center" },
        { id: "right", title: "Right" },
      ]}
      onChange={onChange}
    />
  );
}

function TypographySliders({
  textOffsetX,
  textOffsetY,
  textAlign,
  titleAlign,
  headingAlign,
  subheadingAlign,
  bodyAlign,
  sectionHeight,
  headingSize,
  subheadingSize,
  headingFont,
  subheadingFont,
  headlineStyle,
  subheadlineStyle,
  titleSize,
  titleFont,
  bodySize,
  showVerticalOffset = true,
  showTitleSize = false,
  showBodySize = false,
  sizeKeys = "section",
  onChange,
}: {
  textOffsetX?: number;
  textOffsetY?: number;
  textAlign?: string;
  titleAlign?: string;
  headingAlign?: string;
  subheadingAlign?: string;
  bodyAlign?: string;
  sectionHeight?: number;
  headingSize?: number | string;
  subheadingSize?: number | string;
  headingFont?: string;
  subheadingFont?: string;
  headlineStyle?: string;
  subheadlineStyle?: string;
  titleSize?: number | string;
  titleFont?: string;
  bodySize?: number | string;
  showVerticalOffset?: boolean;
  showTitleSize?: boolean;
  showBodySize?: boolean;
  /** hero uses headlineSize keys; sections use headingSize */
  sizeKeys?: "section" | "hero";
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const offsetX = normalizeOffset(textOffsetX, 50);
  const offsetY = normalizeOffset(textOffsetY, 50);
  const sharedAlign: "left" | "center" | "right" =
    textAlign === "left" || textAlign === "center" || textAlign === "right"
      ? textAlign
      : sizeKeys === "hero"
        ? "center"
        : "left";
  const hSize = normalizeTextSizeScale(headingSize, 5);
  const sSize = normalizeTextSizeScale(subheadingSize, 4);
  const tSize = normalizeTextSizeScale(titleSize, 3);
  const bSize = normalizeTextSizeScale(bodySize, 4);
  const hFont = normalizeSiteFontId(
    headingFont ?? fontIdFromLegacyStyle(headlineStyle),
    sizeKeys === "hero" ? "fraunces" : "fraunces",
  );
  const sFont = normalizeSiteFontId(
    subheadingFont ?? fontIdFromLegacyStyle(subheadlineStyle),
    "source-sans",
  );
  const tFont = normalizeSiteFontId(titleFont, "source-sans");

  return (
    <div className="space-y-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]">
        Text look & place
      </p>
      <SliderField
        label="Section height"
        value={normalizeSectionHeight(sectionHeight)}
        min={1}
        max={10}
        leftHint="Short"
        rightHint="Tall"
        onChange={(value) => onChange({ sectionHeight: value })}
      />
      <p className="text-[11px] text-[#64748b]">
        Shortens or lengthens the empty space above and below this section.
      </p>
      <SliderField
        label="Left ← → Right"
        value={offsetX}
        min={0}
        max={100}
        leftHint="Left"
        rightHint="Right"
        onChange={(value) => onChange({ textOffsetX: value })}
      />
      {showVerticalOffset ? (
        <SliderField
          label="Up ← → Down"
          value={offsetY}
          min={0}
          max={100}
          leftHint="Top"
          rightHint="Bottom"
          onChange={(value) => onChange({ textOffsetY: value })}
        />
      ) : null}
      {showTitleSize ? (
        <p className="text-[11px] text-[#64748b]">
          Left/Right and Up/Down move the title, heading, subheading, and
          paragraphs together. Alignment is separate.
        </p>
      ) : null}
      {showTitleSize ? (
        <AlignChoice
          label="Title align"
          value={titleAlign}
          fallback={sharedAlign}
          onChange={(value) => onChange({ titleAlign: value })}
        />
      ) : null}
      <AlignChoice
        label="Heading align"
        value={headingAlign}
        fallback={sharedAlign}
        onChange={(value) => onChange({ headingAlign: value })}
      />
      <AlignChoice
        label="Subheading align"
        value={subheadingAlign}
        fallback={sharedAlign}
        onChange={(value) => onChange({ subheadingAlign: value })}
      />
      {showBodySize ? (
        <AlignChoice
          label="Paragraph align"
          value={bodyAlign}
          fallback={sharedAlign}
          onChange={(value) => onChange({ bodyAlign: value })}
        />
      ) : null}
      {showTitleSize ? (
        <SliderField
          label="Title size"
          value={tSize}
          min={1}
          max={TEXT_SIZE_SCALE_MAX}
          leftHint="Small"
          rightHint="Large"
          onChange={(value) => onChange({ titleSize: value })}
        />
      ) : null}
      <SliderField
        label="Heading size"
        value={hSize}
        min={1}
        max={TEXT_SIZE_SCALE_MAX}
        leftHint="Small"
        rightHint="Large"
        onChange={(value) =>
          onChange(
            sizeKeys === "hero"
              ? { headingSize: value, headlineSize: value }
              : { headingSize: value },
          )
        }
      />
      <SliderField
        label="Subheading size"
        value={sSize}
        min={1}
        max={TEXT_SIZE_SCALE_MAX}
        leftHint="Small"
        rightHint="Large"
        onChange={(value) =>
          onChange(
            sizeKeys === "hero"
              ? { subheadingSize: value }
              : { subheadingSize: value },
          )
        }
      />
      {showBodySize ? (
        <SliderField
          label="Paragraph size"
          value={bSize}
          min={1}
          max={TEXT_SIZE_SCALE_MAX}
          leftHint="Small"
          rightHint="Large"
          onChange={(value) => onChange({ bodySize: value })}
        />
      ) : null}
      {showTitleSize ? (
        <FontSelect
          label="Title font"
          value={tFont}
          onChange={(value) => onChange({ titleFont: value })}
        />
      ) : null}
      <FontSelect
        label="Heading font"
        value={hFont}
        onChange={(value) =>
          onChange(
            sizeKeys === "hero"
              ? { headingFont: value, headlineStyle: value }
              : { headingFont: value },
          )
        }
      />
      <FontSelect
        label="Subheading font"
        value={sFont}
        onChange={(value) =>
          onChange(
            sizeKeys === "hero"
              ? { subheadingFont: value, subheadlineStyle: value }
              : { subheadingFont: value },
          )
        }
      />
    </div>
  );
}

/** Heading / Subheading label row with color swatch on the side. */
function CopyFieldWithColor({
  label,
  value,
  onChange,
  color,
  onColorChange,
  themeColors,
  autoColorPreview = "ink",
  hint,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  color?: string;
  onColorChange: (value: string) => void;
  themeColors: ThemeColorSwatches;
  autoColorPreview?: "ink" | "white";
  hint?: string;
  multiline?: boolean;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#0f172a]">{label}</span>
        <TextColorPicker
          label={label}
          value={color}
          theme={themeColors}
          autoPreview={autoColorPreview}
          variant="inline"
          onChange={onColorChange}
        />
      </div>
      {multiline ? (
        <textarea
          className="owner-input min-h-[72px]"
          value={value}
          placeholder="Optional line under the heading"
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className="owner-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint ? (
        <span className="mt-1 block text-xs font-normal text-[#64748b]">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

function SectionCopyFields({
  heading,
  subheading,
  titleText = "",
  paragraphs,
  typography,
  themeColors,
  autoColorPreview = "ink",
  onChange,
  headingHint,
  subheadingHint,
  showVerticalOffset = true,
  showStoryCopy = false,
}: {
  heading: string;
  subheading: string;
  titleText?: string;
  paragraphs?: string[];
  typography?: {
    textAlign?: string;
    textOffsetX?: number;
    textOffsetY?: number;
    headingSize?: number;
    subheadingSize?: number;
    headingFont?: string;
    subheadingFont?: string;
    headingColor?: string;
    subheadingColor?: string;
    titleSize?: number;
    titleFont?: string;
    titleColor?: string;
    titleAlign?: string;
    headingAlign?: string;
    subheadingAlign?: string;
    bodyAlign?: string;
    bodySize?: number;
    sectionHeight?: number;
  };
  themeColors: ThemeColorSwatches;
  autoColorPreview?: "ink" | "white";
  onChange: (patch: Record<string, unknown>) => void;
  headingHint?: string;
  subheadingHint?: string;
  showVerticalOffset?: boolean;
  showStoryCopy?: boolean;
}) {
  const paraList =
    paragraphs && paragraphs.length
      ? paragraphs
      : paragraphsFromProps({
          paragraphs,
          body: undefined,
        });

  return (
    <div className="space-y-4">
      {showStoryCopy ? (
        <CopyFieldWithColor
          label="Title"
          value={titleText}
          onChange={(value) => onChange({ titleText: value })}
          color={typography?.titleColor}
          onColorChange={(value) => onChange({ titleColor: value })}
          themeColors={themeColors}
          autoColorPreview={autoColorPreview}
          hint="Short line above the heading. This is on the page — not the tab name in studio."
        />
      ) : null}
      <CopyFieldWithColor
        label="Heading"
        value={heading}
        onChange={(value) => onChange({ heading: value })}
        color={typography?.headingColor}
        onColorChange={(value) => onChange({ headingColor: value })}
        themeColors={themeColors}
        autoColorPreview={autoColorPreview}
        hint={headingHint}
      />
      <CopyFieldWithColor
        label="Subheading"
        value={subheading}
        onChange={(value) => onChange({ subheading: value })}
        color={typography?.subheadingColor}
        onColorChange={(value) => onChange({ subheadingColor: value })}
        themeColors={themeColors}
        autoColorPreview={autoColorPreview}
        hint={subheadingHint}
        multiline
      />
      {showStoryCopy ? (
        <ParagraphListFields
          paragraphs={paraList}
          onChange={(next) =>
            onChange({
              paragraphs: next,
              body: bodyFromParagraphs(next),
            })
          }
        />
      ) : null}
      <TypographySliders
        textOffsetX={typography?.textOffsetX}
        textOffsetY={typography?.textOffsetY}
        textAlign={typography?.textAlign}
        headingSize={typography?.headingSize}
        subheadingSize={typography?.subheadingSize}
        headingFont={typography?.headingFont}
        subheadingFont={typography?.subheadingFont}
        titleSize={typography?.titleSize}
        titleFont={typography?.titleFont}
        titleAlign={typography?.titleAlign}
        headingAlign={typography?.headingAlign}
        subheadingAlign={typography?.subheadingAlign}
        bodyAlign={typography?.bodyAlign}
        bodySize={typography?.bodySize}
        sectionHeight={typography?.sectionHeight}
        showVerticalOffset={showVerticalOffset}
        showTitleSize={showStoryCopy}
        showBodySize={showStoryCopy}
        onChange={onChange}
      />
    </div>
  );
}

function ParagraphListFields({
  paragraphs,
  onChange,
}: {
  paragraphs: string[];
  onChange: (next: string[]) => void;
}) {
  const rows = paragraphs.length ? paragraphs : [""];
  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-[#0f172a]">Paragraphs</span>
      <p className="text-xs text-[#64748b]">
        Each box is its own paragraph on the page.
      </p>
      {rows.map((text, index) => (
        <div key={index} className="flex gap-2">
          <textarea
            className="owner-input min-h-[72px] flex-1"
            value={text}
            placeholder={`Paragraph ${index + 1}`}
            onChange={(event) => {
              const next = [...rows];
              next[index] = event.target.value;
              onChange(next);
            }}
          />
          <button
            type="button"
            className="owner-btn-secondary h-10 shrink-0 self-start !px-2 text-xs"
            disabled={rows.length <= 1}
            onClick={() => {
              const next = rows.filter((_, i) => i !== index);
              onChange(next.length ? next : [""]);
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="owner-btn-secondary w-full !py-2 text-sm"
        onClick={() => onChange([...rows, ""])}
      >
        Add paragraph
      </button>
    </div>
  );
}

function CustomPageFields({
  section,
  themeColors,
  onChangeProps,
  onAutoPhoneFocus,
  focusingPhone = false,
  focusHint = null,
  focusError = null,
}: {
  section: SiteSection;
  themeColors: ThemeColorSwatches;
  onChangeProps: (patch: Record<string, unknown>) => void;
  onAutoPhoneFocus?: () => void;
  focusingPhone?: boolean;
  focusHint?: string | null;
  focusError?: string | null;
}) {
  const props = section.props as {
    heading?: string;
    subheading?: string;
    body?: string;
    textAlign?: string;
    textOffsetX?: number;
    textOffsetY?: number;
    headingSize?: number;
    subheadingSize?: number;
    headingFont?: string;
    subheadingFont?: string;
    headingColor?: string;
    subheadingColor?: string;
    imageFit?: "cover" | "contain";
    imagePosition?: "center" | "top" | "bottom";
    mediaVeil?: "none" | "light" | "medium" | "heavy";
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#64748b]">
        Like the main front page: a big photo with heading and subheading on
        top.
      </p>
      <SectionCopyFields
        heading={props.heading ?? section.title ?? ""}
        subheading={props.subheading ?? props.body ?? ""}
        typography={props}
        themeColors={themeColors}
        autoColorPreview="white"
        showVerticalOffset
        onChange={(patch) => {
          // Keep body in sync so older about render paths still see copy.
          if ("subheading" in patch) {
            onChangeProps({
              ...patch,
              body: String(patch.subheading ?? ""),
            });
            return;
          }
          onChangeProps(patch);
        }}
        headingHint="Large title on the photo."
        subheadingHint="Sits under the heading on the photo."
      />
      <ImageFitFields
        fit={props.imageFit}
        position={props.imagePosition}
        fitFallback="contain"
        onChange={onChangeProps}
        onAutoPhoneFocus={onAutoPhoneFocus}
        focusingPhone={focusingPhone}
        focusHint={focusHint}
        focusError={focusError}
      />
      <ChoiceRow
        label="Photo dimming"
        value={
          props.mediaVeil === "none" ||
          props.mediaVeil === "light" ||
          props.mediaVeil === "medium" ||
          props.mediaVeil === "heavy"
            ? props.mediaVeil
            : "light"
        }
        options={[
          { id: "none", title: "Off", blurb: "True photo colors" },
          { id: "light", title: "Light", blurb: "Slight dim" },
          { id: "medium", title: "Medium", blurb: "Stronger" },
          { id: "heavy", title: "Heavy", blurb: "Strong darken" },
        ]}
        onChange={(value) => onChangeProps({ mediaVeil: value })}
      />
      <p className="text-xs text-[#64748b]">
        Add a photo below — tap one from your library or upload a new one.
      </p>
    </div>
  );
}

function destinationsOnSite(presentSections?: SiteSection[]) {
  const catalogByType = new Map(
    MENU_LINK_DESTINATIONS.map((dest) => [dest.type, dest]),
  );
  const heroFallback = {
    type: "hero" as SectionType,
    label: "Main front",
    defaultButton: "Home",
    sectionId: "hero_01",
  };

  if (!presentSections?.length) {
    return [heroFallback];
  }

  const available: {
    type: SectionType;
    label: string;
    defaultButton: string;
    /** Full section id when multiple of the same type exist (custom pages). */
    sectionId?: string;
  }[] = [];
  const seen = new Set<string>();

  for (const section of presentSections) {
    if (section.type === "navbar" || section.type === "footer") continue;
    const catalog = catalogByType.get(section.type);
    if (!catalog && section.type !== "hero") continue;
    const key = section.id;
    if (seen.has(key)) continue;
    seen.add(key);
    const name = sectionDisplayName(
      section,
      catalog?.label ?? (section.type === "hero" ? "Main front" : section.type),
    );
    available.push({
      type: section.type,
      label: name,
      defaultButton: section.title?.trim() || catalog?.defaultButton || name,
      sectionId: section.id,
    });
  }

  return available.length > 0 ? available : [heroFallback];
}

function destOptionValue(dest: {
  type: string;
  sectionId?: string;
}): string {
  return dest.sectionId ?? dest.type;
}

function PropFields({
  section,
  themeColors,
  presentSections,
  onChangeProps,
  onReplace,
  onAutoPhoneFocus,
  focusingPhone = false,
  focusHint = null,
  focusError = null,
}: {
  section: SiteSection;
  themeColors: ThemeColorSwatches;
  presentSections?: SiteSection[];
  onChangeProps: (patch: Record<string, unknown>) => void;
  onReplace: (section: SiteSection) => void;
  onAutoPhoneFocus?: () => void;
  focusingPhone?: boolean;
  focusHint?: string | null;
  focusError?: string | null;
}) {
  const destinations = destinationsOnSite(presentSections);

  switch (section.type) {
    case "navbar":
      return (
        <>
          <TextField
            label="Brand name"
            value={section.props.brandName ?? ""}
            onChange={(value) => onChangeProps({ brandName: value })}
          />
          <div className="space-y-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]">
              Word height & font
            </p>
            <SliderField
              label="Brand word height"
              value={normalizeTextSizeScale(section.props.brandSize, 5)}
              min={1}
              max={TEXT_SIZE_SCALE_MAX}
              leftHint="Short"
              rightHint="Tall"
              onChange={(value) => onChangeProps({ brandSize: value })}
            />
            <SliderField
              label="Menu link word height"
              value={normalizeTextSizeScale(section.props.linkSize, 4)}
              min={1}
              max={TEXT_SIZE_SCALE_MAX}
              leftHint="Short"
              rightHint="Tall"
              onChange={(value) => onChangeProps({ linkSize: value })}
            />
            <SliderField
              label="Visit button word height"
              value={normalizeTextSizeScale(
                section.props.ctaSize,
                normalizeTextSizeScale(section.props.brandSize, 5),
              )}
              min={1}
              max={TEXT_SIZE_SCALE_MAX}
              leftHint="Short"
              rightHint="Tall"
              onChange={(value) => onChangeProps({ ctaSize: value })}
            />
            <SliderField
              label="Navbar bar height"
              value={normalizeSizeScale(
                section.props.barHeight,
                Math.max(
                  normalizeSizeScale(section.props.brandSize, 5),
                  normalizeSizeScale(section.props.linkSize, 4),
                  normalizeSizeScale(
                    section.props.ctaSize,
                    normalizeSizeScale(section.props.brandSize, 5),
                  ),
                ),
              )}
              min={1}
              max={10}
              leftHint="Thin"
              rightHint="Tall"
              onChange={(value) => onChangeProps({ barHeight: value })}
            />
            <FontSelect
              label="Brand font"
              value={normalizeSiteFontId(section.props.brandFont, "fraunces")}
              onChange={(value) => onChangeProps({ brandFont: value })}
            />
            <FontSelect
              label="Menu link font"
              value={normalizeSiteFontId(section.props.linkFont, "source-sans")}
              onChange={(value) => onChangeProps({ linkFont: value })}
            />
          </div>
          <div className="space-y-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]">
              Placement
            </p>
            <p className="text-xs font-normal text-[#64748b]">
              Use Brand side / Menu buttons position below. Free left-right
              nudges were removed — they were pushing Visit off-screen.
            </p>
          </div>
          <NavbarLinksFields
            links={section.props.links ?? []}
            destinations={destinations}
            onChange={(links) => onChangeProps({ links })}
          />
          <TextField
            label="Solid button (right side)"
            value={section.props.ctaLabel ?? ""}
            onChange={(value) => onChangeProps({ ctaLabel: value })}
          />
          <label className="owner-label">
            Solid button goes to
            <select
              className="owner-input"
              value={(() => {
                const current = editableNavFromHref(
                  section.props.ctaLabel ?? "Home",
                  section.props.ctaHref ?? "#hero_01",
                ).target;
                const byId = destinations.find(
                  (dest) => dest.sectionId === current,
                );
                if (byId) return destOptionValue(byId);
                const byType = destinations.find(
                  (dest) => dest.type === current,
                );
                return (
                  destOptionValue(byType ?? destinations[0] ?? { type: "hero" })
                );
              })()}
              onChange={(event) => {
                const dest =
                  destinations.find(
                    (item) => destOptionValue(item) === event.target.value,
                  ) ?? destinations[0];
                if (!dest) return;
                onChangeProps({
                  ctaHref: `#${dest.sectionId ?? `${dest.type}_01`}`,
                  ctaLabel: section.props.ctaLabel?.trim()
                    ? section.props.ctaLabel
                    : dest.defaultButton,
                });
              }}
            >
              {destinations.map((dest) => (
                <option
                  key={destOptionValue(dest)}
                  value={destOptionValue(dest)}
                >
                  {dest.label}
                </option>
              ))}
            </select>
          </label>
          <ChoiceRow
            label="Brand side"
            value={section.props.brandSide === "right" ? "right" : "left"}
            options={[
              { id: "left", title: "Left" },
              { id: "right", title: "Right" },
            ]}
            onChange={(value) => onChangeProps({ brandSide: value })}
          />
          <ChoiceRow
            label="Menu buttons position"
            value={
              section.props.linksAlign === "left" ||
              section.props.linksAlign === "right" ||
              section.props.linksAlign === "center"
                ? section.props.linksAlign
                : "center"
            }
            options={[
              { id: "left", title: "Left" },
              { id: "center", title: "Center" },
              { id: "right", title: "Right" },
            ]}
            onChange={(value) => onChangeProps({ linksAlign: value })}
          />
          <SliderField
            label="Space between menu buttons"
            value={normalizeSizeScale(
              typeof section.props.linkGap === "string"
                ? section.props.linkGap === "sm"
                  ? 3
                  : section.props.linkGap === "lg"
                    ? 7
                    : section.props.linkGap === "xl"
                      ? 9
                      : 5
                : section.props.linkGap,
              5,
            )}
            min={1}
            max={10}
            leftHint="Tight"
            rightHint="Wide"
            onChange={(value) => onChangeProps({ linkGap: value })}
          />
          <ChoiceRow
            label="Mobile menu look"
            value={
              section.props.mobileMenuStyle === "solid" ||
              section.props.mobileMenuStyle === "frosted" ||
              section.props.mobileMenuStyle === "clear"
                ? section.props.mobileMenuStyle
                : section.variant === "transparent-overlay" ||
                    section.variant === "floating-pill"
                  ? "clear"
                  : "solid"
            }
            options={[
              {
                id: "clear",
                title: "Clear",
                blurb: "See the photo through the links",
              },
              {
                id: "frosted",
                title: "Frosted",
                blurb: "Soft blur over the page",
              },
              {
                id: "solid",
                title: "Solid",
                blurb: "Opaque panel",
              },
            ]}
            onChange={(value) => onChangeProps({ mobileMenuStyle: value })}
          />
        </>
      );
    case "hero":
      return (
        <>
          <TextField
            label="Eyebrow"
            value={section.props.eyebrow ?? ""}
            onChange={(value) => onChangeProps({ eyebrow: value })}
          />
          <CopyFieldWithColor
            label="Heading"
            value={section.props.headline}
            onChange={(value) => onChangeProps({ headline: value })}
            color={section.props.headingColor}
            onColorChange={(value) => onChangeProps({ headingColor: value })}
            themeColors={themeColors}
            autoColorPreview="white"
          />
          <CopyFieldWithColor
            label="Subheading"
            value={section.props.subheadline ?? ""}
            onChange={(value) => onChangeProps({ subheadline: value })}
            color={section.props.subheadingColor}
            onColorChange={(value) =>
              onChangeProps({ subheadingColor: value })
            }
            themeColors={themeColors}
            autoColorPreview="white"
          />
          <TypographySliders
            sizeKeys="hero"
            showVerticalOffset
            textOffsetX={section.props.textOffsetX}
            textOffsetY={section.props.textOffsetY}
            textAlign={section.props.textAlign}
            headingAlign={section.props.headingAlign}
            subheadingAlign={section.props.subheadingAlign}
            sectionHeight={section.props.sectionHeight}
            headingSize={
              section.props.headingSize ?? section.props.headlineSize
            }
            subheadingSize={section.props.subheadingSize}
            headingFont={section.props.headingFont}
            subheadingFont={section.props.subheadingFont}
            headlineStyle={
              typeof section.props.headlineStyle === "string"
                ? section.props.headlineStyle
                : undefined
            }
            subheadlineStyle={
              typeof section.props.subheadlineStyle === "string"
                ? section.props.subheadlineStyle
                : undefined
            }
            onChange={onChangeProps}
          />
          <ChoiceRow
            label="Photo dimming"
            value={
              section.props.mediaVeil === "none" ||
              section.props.mediaVeil === "light" ||
              section.props.mediaVeil === "medium" ||
              section.props.mediaVeil === "heavy"
                ? section.props.mediaVeil
                : "light"
            }
            options={[
              { id: "none", title: "Off", blurb: "True photo colors" },
              { id: "light", title: "Light", blurb: "Slight dim" },
              { id: "medium", title: "Medium", blurb: "Old default" },
              { id: "heavy", title: "Heavy", blurb: "Strong darken" },
            ]}
            onChange={(value) => onChangeProps({ mediaVeil: value })}
          />
          <ChoiceRow
            label="Bottom photo fade"
            value={section.props.bottomFade === "soft" ? "soft" : "none"}
            options={[
              {
                id: "none",
                title: "Off",
                blurb: "Full photo to the edge",
              },
              {
                id: "soft",
                title: "Soft",
                blurb: "Wash into the page color below",
              },
            ]}
            onChange={(value) => onChangeProps({ bottomFade: value })}
          />
          <ImageFitFields
            fit={section.props.imageFit}
            position={section.props.imagePosition}
            fitFallback="contain"
            onChange={onChangeProps}
            onAutoPhoneFocus={onAutoPhoneFocus}
            focusingPhone={focusingPhone}
            focusHint={focusHint}
            focusError={focusError}
          />
          <TextField
            label="CTA label"
            value={section.props.ctaLabel ?? ""}
            onChange={(value) => onChangeProps({ ctaLabel: value })}
          />
          <TextField
            label="CTA link"
            value={section.props.ctaHref ?? ""}
            onChange={(value) => onChangeProps({ ctaHref: value })}
          />
          <CtaStyleField
            label="Main button look"
            value={section.props.ctaStyle === "ghost" ? "ghost" : "solid"}
            onChange={(value) => onChangeProps({ ctaStyle: value })}
          />
          <TextField
            label="Second button label"
            value={
              section.props.secondaryCtaLabel == null
                ? "Learn More"
                : section.props.secondaryCtaLabel
            }
            onChange={(value) => onChangeProps({ secondaryCtaLabel: value })}
            hint="Clear this to hide the second button"
          />
          <CtaStyleField
            label="Second button look"
            value={
              section.props.secondaryCtaStyle === "ghost" ? "ghost" : "solid"
            }
            onChange={(value) => onChangeProps({ secondaryCtaStyle: value })}
          />
        </>
      );
    case "about":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            titleText={section.props.titleText ?? ""}
            paragraphs={paragraphsFromProps(section.props)}
            typography={section.props}
            themeColors={themeColors}
            autoColorPreview={
              section.variant === "fullscreen-image" ? "white" : "ink"
            }
            showVerticalOffset
            showStoryCopy
            onChange={onChangeProps}
          />
          <TextField
            label="Pull quote"
            value={section.props.pullQuote ?? ""}
            onChange={(value) => onChangeProps({ pullQuote: value })}
          />
          <TextAreaField
            label="Principles (one per line)"
            value={(section.props.principles ?? []).join("\n")}
            onChange={(value) =>
              onChangeProps({
                principles: value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean),
              })
            }
          />
          <ChoiceRow
            label="Photo dimming"
            value={
              section.props.mediaVeil === "none" ||
              section.props.mediaVeil === "light" ||
              section.props.mediaVeil === "medium" ||
              section.props.mediaVeil === "heavy"
                ? section.props.mediaVeil
                : "light"
            }
            options={[
              { id: "none", title: "Off", blurb: "True photo colors" },
              { id: "light", title: "Light", blurb: "Slight dim" },
              { id: "medium", title: "Medium", blurb: "Stronger" },
              { id: "heavy", title: "Heavy", blurb: "Strong darken" },
            ]}
            onChange={(value) => onChangeProps({ mediaVeil: value })}
          />
          <ImageFitFields
            fit={section.props.imageFit}
            position={section.props.imagePosition}
            fitFallback="contain"
            imageSize={section.props.imageSize}
            imageOffsetX={section.props.imageOffsetX}
            imageOffsetY={section.props.imageOffsetY}
            showImageSize={
              section.variant === "image-left" ||
              section.variant === "image-right" ||
              section.variant === "founder-portrait"
            }
            onChange={onChangeProps}
            onAutoPhoneFocus={onAutoPhoneFocus}
            focusingPhone={focusingPhone}
            focusHint={focusHint}
            focusError={focusError}
          />
        </>
      );
    case "services":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            typography={section.props}
            themeColors={themeColors}
            onChange={onChangeProps}
          />
          <ImageFitFields
            fit={section.props.imageFit}
            position={section.props.imagePosition}
            fitFallback="contain"
            onChange={onChangeProps}
            onAutoPhoneFocus={onAutoPhoneFocus}
            focusingPhone={focusingPhone}
            focusHint={focusHint}
            focusError={focusError}
          />
          <ItemsEditor
            showHeading={false}
            heading={section.props.heading ?? ""}
            onHeading={(heading) => onChangeProps({ heading })}
            items={section.props.items}
            onItems={(items) => onChangeProps({ items })}
            blankItem={{ name: "", description: "" }}
            renderItem={(item, index, update) => (
              <>
                <TextField
                  label={`Service ${index + 1} name`}
                  value={item.name}
                  onChange={(name) => update({ ...item, name })}
                />
                <TextField
                  label="Description"
                  value={item.description ?? ""}
                  onChange={(description) => update({ ...item, description })}
                />
              </>
            )}
          />
        </>
      );
    case "pricing":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            typography={section.props}
            themeColors={themeColors}
            onChange={onChangeProps}
          />
          <ItemsEditor
            showHeading={false}
            heading={section.props.heading ?? ""}
            onHeading={(heading) => onChangeProps({ heading })}
            items={section.props.items}
            onItems={(items) => onChangeProps({ items })}
            blankItem={{ name: "", price: "", description: "" }}
            renderItem={(item, index, update) => (
              <>
                <TextField
                  label={`Package ${index + 1}`}
                  value={item.name}
                  onChange={(name) => update({ ...item, name })}
                />
                <TextField
                  label="Price"
                  value={item.price}
                  onChange={(price) => update({ ...item, price })}
                />
                <TextField
                  label="Description"
                  value={item.description ?? ""}
                  onChange={(description) => update({ ...item, description })}
                />
              </>
            )}
          />
        </>
      );
    case "gallery":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            typography={section.props}
            themeColors={themeColors}
            onChange={onChangeProps}
          />
          <ImageFitFields
            fit={section.props.imageFit}
            position={section.props.imagePosition}
            fitFallback="contain"
            onChange={onChangeProps}
            onAutoPhoneFocus={onAutoPhoneFocus}
            focusingPhone={focusingPhone}
            focusHint={focusHint}
            focusError={focusError}
          />
        </>
      );
    case "testimonials":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            typography={section.props}
            themeColors={themeColors}
            onChange={onChangeProps}
          />
          <ItemsEditor
            showHeading={false}
            heading={section.props.heading ?? ""}
            onHeading={(heading) => onChangeProps({ heading })}
            items={section.props.items}
            onItems={(items) => onChangeProps({ items })}
            blankItem={{ quote: "", name: "", role: "" } satisfies TestimonialItem}
            renderItem={(item, index, update) => (
              <>
                <TextAreaField
                  label={`Quote ${index + 1}`}
                  value={item.quote}
                  onChange={(quote) => update({ ...item, quote })}
                />
                <TextField
                  label="Name"
                  value={item.name}
                  onChange={(name) => update({ ...item, name })}
                />
                <TextField
                  label="Role"
                  value={item.role ?? ""}
                  onChange={(role) => update({ ...item, role })}
                />
              </>
            )}
          />
        </>
      );
    case "cta":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading}
            subheading={section.props.subheading ?? section.props.body ?? ""}
            typography={section.props}
            themeColors={themeColors}
            onChange={(patch) => {
              if ("subheading" in patch) {
                onChangeProps({
                  ...patch,
                  body: String(patch.subheading ?? ""),
                });
                return;
              }
              onChangeProps(patch);
            }}
          />
          <TextField
            label="CTA label"
            value={section.props.ctaLabel ?? ""}
            onChange={(value) => onChangeProps({ ctaLabel: value })}
          />
          <TextField
            label="CTA link"
            value={section.props.ctaHref ?? ""}
            onChange={(value) => onChangeProps({ ctaHref: value })}
          />
        </>
      );
    case "contact":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            typography={section.props}
            themeColors={themeColors}
            onChange={onChangeProps}
          />
          <TextField
            label="Address"
            value={section.props.address ?? ""}
            onChange={(value) => onChangeProps({ address: value })}
          />
          <TextField
            label="Phone"
            value={section.props.phone ?? ""}
            onChange={(value) => onChangeProps({ phone: value })}
          />
          <TextField
            label="Email"
            value={section.props.email ?? ""}
            onChange={(value) => onChangeProps({ email: value })}
          />
          <TextField
            label="Hours"
            value={section.props.hours ?? ""}
            onChange={(value) => onChangeProps({ hours: value })}
          />
          <SocialFields
            social={section.props.social}
            onChange={(social) => onChangeProps({ social })}
          />
        </>
      );
    case "footer":
      return (
        <>
          <TextField
            label="Brand name"
            value={section.props.brandName ?? ""}
            onChange={(value) => onChangeProps({ brandName: value })}
          />
          <TextField
            label="Tagline"
            value={section.props.tagline ?? ""}
            onChange={(value) => onChangeProps({ tagline: value })}
          />
          <SliderField
            label="Section height"
            value={normalizeSectionHeight(section.props.sectionHeight)}
            min={1}
            max={10}
            leftHint="Short"
            rightHint="Tall"
            onChange={(value) => onChangeProps({ sectionHeight: value })}
          />
          <div className="space-y-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]">
              Footer text size & font
            </p>
            <SliderField
              label="Brand / tagline size"
              value={normalizeTextSizeScale(section.props.brandSize, 5)}
              min={1}
              max={TEXT_SIZE_SCALE_MAX}
              leftHint="Small"
              rightHint="Large"
              onChange={(value) => onChangeProps({ brandSize: value })}
            />
            <SliderField
              label="Link size"
              value={normalizeTextSizeScale(section.props.linkSize, 4)}
              min={1}
              max={TEXT_SIZE_SCALE_MAX}
              leftHint="Small"
              rightHint="Large"
              onChange={(value) => onChangeProps({ linkSize: value })}
            />
            <FontSelect
              label="Brand font"
              value={normalizeSiteFontId(section.props.brandFont, "fraunces")}
              onChange={(value) => onChangeProps({ brandFont: value })}
            />
            <FontSelect
              label="Link font"
              value={normalizeSiteFontId(section.props.linkFont, "source-sans")}
              onChange={(value) => onChangeProps({ linkFont: value })}
            />
          </div>
          <TextField
            label="Copyright"
            value={section.props.copyright ?? ""}
            onChange={(value) => onChangeProps({ copyright: value })}
          />
          <SocialFields
            social={section.props.social}
            onChange={(social) => onChangeProps({ social })}
          />
        </>
      );
    default:
      void onReplace;
      return null;
  }
}

function isPlaceholderNavLabel(
  label: string,
  destType: string | undefined,
  destinations: { type: string; defaultButton: string }[],
): boolean {
  const trimmed = label.trim();
  if (!trimmed || trimmed === "Link") return true;
  if (!destType) return false;
  const dest = destinations.find((item) => item.type === destType);
  return Boolean(dest && trimmed === dest.defaultButton);
}

function NavbarLinksFields({
  links,
  destinations,
  onChange,
}: {
  links: NavLink[];
  destinations: {
    type: SectionType;
    label: string;
    defaultButton: string;
    sectionId?: string;
  }[];
  onChange: (links: NavLink[]) => void;
}) {
  const available =
    destinations.length > 0
      ? destinations
      : [
          {
            type: "hero" as SectionType,
            label: "Main front",
            defaultButton: "Home",
            sectionId: "hero_01",
          },
        ];
  const editable: EditableNavLink[] = links.length
    ? links.map((link) => editableNavFromHref(link.label, link.href))
    : [{ label: "Home", mode: "scroll", target: "hero" }];

  function commit(next: EditableNavLink[]) {
    // Keep whatever the owner typed — including while the field is mid-edit.
    // Only fall back when the label is still blank after trim.
    onChange(
      next.map((link) => {
        const destType =
          link.mode === "scroll"
            ? "hero"
            : link.target.replace(/^#/, "").split("_")[0] || "hero";
        const dest =
          available.find((item) => item.type === destType) ?? available[0];
        const label = link.label.trim() || dest.defaultButton;
        return {
          label,
          href: hrefFromNavLink({ ...link, label }),
        };
      }),
    );
  }

  function updateAt(index: number, patch: Partial<EditableNavLink>) {
    commit(
      editable.map((link, i) => (i === index ? { ...link, ...patch } : link)),
    );
  }

  function moveAt(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= editable.length) return;
    const next = [...editable];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    commit(next);
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="owner-label">Menu buttons</p>
        <p className="text-xs owner-muted-text">
          Name the button, then pick the page it scrolls to. The list uses the
          names you gave each section — you can have several Story, Offer, or
          Visit pages.
        </p>
      </div>
      {editable.map((link, index) => {
        const destType =
          link.mode === "scroll"
            ? "hero"
            : link.target.replace(/^#/, "").split("_")[0] || "hero";
        return (
          <div
            key={`menu-link-${index}`}
            className="space-y-2 rounded-xl border border-[#e2e8f0] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                Button {index + 1}
              </p>
              {editable.length > 1 ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="rounded-md border border-[#e2e8f0] px-2 py-1 text-xs text-[#475569] disabled:opacity-40"
                    disabled={index === 0}
                    aria-label={`Move ${link.label || "button"} left`}
                    onClick={() => moveAt(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="rounded-md border border-[#e2e8f0] px-2 py-1 text-xs text-[#475569] disabled:opacity-40"
                    disabled={index === editable.length - 1}
                    aria-label={`Move ${link.label || "button"} right`}
                    onClick={() => moveAt(index, 1)}
                  >
                    ↓
                  </button>
                </div>
              ) : null}
            </div>
            <label className="owner-label">
              Name
              <input
                className="owner-input mt-2"
                value={link.label}
                placeholder="e.g. Wines, Our story, Visit"
                onChange={(event) => {
                  const value = event.target.value;
                  // Allow clearing / typing freely — do not snap back to "Link".
                  const next = editable.map((item, i) =>
                    i === index ? { ...item, label: value } : item,
                  );
                  onChange(
                    next.map((item) => ({
                      label: item.label,
                      href: hrefFromNavLink(item),
                    })),
                  );
                }}
                onBlur={(event) => {
                  const value = event.target.value.trim();
                  const dest =
                    available.find((item) => item.type === destType) ??
                    available[0];
                  if (!value) {
                    updateAt(index, { label: dest.defaultButton });
                  }
                }}
              />
            </label>
            <label className="owner-label">
              Goes to
              <select
                className="owner-input"
                value={(() => {
                  const linkTarget = link.target.replace(/^#/, "");
                  const byId = available.find(
                    (dest) => dest.sectionId === linkTarget,
                  );
                  if (byId) return byId.sectionId ?? byId.type;
                  const byType = available.find((dest) => dest.type === destType);
                  return (
                    byType?.sectionId ??
                    byType?.type ??
                    available[0]?.sectionId ??
                    available[0]?.type ??
                    "hero"
                  );
                })()}
                onChange={(event) => {
                  const selected = event.target.value;
                  const dest =
                    available.find(
                      (item) =>
                        item.sectionId === selected || item.type === selected,
                    ) ?? available[0];
                  const followName = isPlaceholderNavLabel(
                    link.label,
                    destType,
                    available,
                  );
                  if (dest.type === "hero") {
                    updateAt(index, {
                      mode: "scroll",
                      target: "hero",
                      label: followName ? dest.defaultButton : link.label,
                    });
                    return;
                  }
                  updateAt(index, {
                    mode: "page",
                    target: dest.sectionId ?? dest.type,
                    label: followName ? dest.defaultButton : link.label,
                  });
                }}
              >
                {available.map((dest) => (
                  <option
                    key={dest.sectionId ?? dest.type}
                    value={dest.sectionId ?? dest.type}
                  >
                    {dest.label}
                  </option>
                ))}
              </select>
            </label>
            {editable.length > 1 ? (
              <button
                type="button"
                className="text-sm text-[#b45309] hover:underline"
                onClick={() =>
                  commit(editable.filter((_, i) => i !== index))
                }
              >
                Remove
              </button>
            ) : null}
          </div>
        );
      })}
      <button
        type="button"
        className="owner-btn-ghost w-full !py-2 text-sm"
        onClick={() => {
          const dest =
            available.find((item) => item.type === "hero") ?? available[0];
          commit([
            ...editable,
            {
              label: dest.defaultButton,
              mode: dest.type === "hero" ? "scroll" : "page",
              target: dest.sectionId ?? dest.type,
            },
          ]);
        }}
      >
        Add menu button
      </button>
      {available.length <= 1 ? (
        <p className="text-xs text-[#64748b]">
          Only sections already on the site appear under Goes to. Use + Section
          first, then link to them here.
        </p>
      ) : null}
    </div>
  );
}

function SocialFields({
  social,
  onChange,
}: {
  social?: SocialLinks;
  onChange: (social: SocialLinks | undefined) => void;
}) {
  function update(key: keyof SocialLinks, value: string) {
    const next: SocialLinks = { ...(social ?? {}), [key]: value || undefined };
    const hasAny = SOCIAL_ENTRIES.some(({ key: entry }) => Boolean(next[entry]?.trim()));
    onChange(hasAny ? next : undefined);
  }

  return (
    <div className="space-y-3">
      <p className="owner-label">Social links (optional)</p>
      <p className="text-xs owner-muted-text">
        Add profile URLs if you have them — leave blank to hide.
      </p>
      {SOCIAL_ENTRIES.map(({ key, label }) => (
        <TextField
          key={key}
          label={label}
          value={social?.[key] ?? ""}
          onChange={(value) => update(key, value)}
        />
      ))}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <label className="owner-label">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="owner-input mt-2"
      />
      {hint ? (
        <span className="mt-1 block text-xs font-normal text-[#64748b]">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

function CtaStyleField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: "solid" | "ghost";
  onChange: (value: "solid" | "ghost") => void;
}) {
  return (
    <ChoiceRow
      label={label}
      value={value}
      onChange={onChange}
      options={[
        {
          id: "solid",
          title: "Solid",
          blurb: "Filled chip — stays visible on photos",
        },
        {
          id: "ghost",
          title: "See-through",
          blurb: "Outline only — can fade into busy images",
        },
      ]}
    />
  );
}

function ImageFitFields({
  fit,
  position,
  fitFallback,
  imageSize,
  imageOffsetX,
  imageOffsetY,
  showImageSize = false,
  onChange,
  onAutoPhoneFocus,
  focusingPhone = false,
  focusHint = null,
  focusError = null,
}: {
  fit?: string;
  position?: string;
  fitFallback: "cover" | "contain";
  imageSize?: number;
  imageOffsetX?: number;
  imageOffsetY?: number;
  showImageSize?: boolean;
  onChange: (patch: Record<string, unknown>) => void;
  onAutoPhoneFocus?: () => void;
  focusingPhone?: boolean;
  focusHint?: string | null;
  focusError?: string | null;
}) {
  return (
    <>
      {showImageSize ? (
        <>
          <SliderField
            label="Photo size"
            value={normalizeImageSize(imageSize)}
            min={1}
            max={IMAGE_SIZE_SCALE_MAX}
            leftHint="Small"
            rightHint="Large"
            onChange={(value) => onChange({ imageSize: value })}
          />
          <SliderField
            label="Left ← → Right"
            value={normalizeOffset(imageOffsetX, 50)}
            min={0}
            max={100}
            leftHint="Left"
            rightHint="Right"
            onChange={(value) => onChange({ imageOffsetX: value })}
          />
          <SliderField
            label="Up ← → Down"
            value={normalizeOffset(imageOffsetY, 50)}
            min={0}
            max={100}
            leftHint="Top"
            rightHint="Bottom"
            onChange={(value) => onChange({ imageOffsetY: value })}
          />
          <p className="text-[11px] text-[#64748b]">
            These move the photo only. Heading sliders above move the words.
          </p>
        </>
      ) : null}
      <ChoiceRow
        label="Photo fit"
        value={fit === "cover" || fit === "contain" ? fit : fitFallback}
        options={[
          {
            id: "cover",
            title: "Crop to fill",
            blurb: "Fills the frame; edges may be cut",
          },
          {
            id: "contain",
            title: "Show full photo",
            blurb: "Entire image visible on desktop and phone — no crop",
          },
        ]}
        onChange={(value) => onChange({ imageFit: value })}
      />
      <ChoiceRow
        label="Photo focus"
        value={
          position === "top" || position === "bottom" || position === "center"
            ? position
            : "center"
        }
        options={[
          { id: "top", title: "Top" },
          { id: "center", title: "Center" },
          { id: "bottom", title: "Bottom" },
        ]}
        onChange={(value) => onChange({ imagePosition: value })}
      />
      {onAutoPhoneFocus ? (
        <div className="mt-2">
          <button
            type="button"
            className="owner-btn-secondary w-full !py-2 text-sm"
            disabled={focusingPhone}
            onClick={onAutoPhoneFocus}
          >
            {focusingPhone ? "Finding phone focus…" : "Auto-focus for phone"}
          </button>
          <p className="mt-1 text-xs text-[#64748b]">
            For Crop to fill only — picks Top / Center / Bottom. Same photo.
          </p>
          {focusHint ? (
            <p className="mt-1 text-xs text-[#0f766e]">{focusHint}</p>
          ) : null}
          {focusError ? (
            <p className="mt-1 text-xs text-[#b91c1c]">{focusError}</p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function ChoiceRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; title: string; blurb?: string }[];
  onChange: (value: T) => void;
}) {
  const cols =
    options.length >= 5
      ? "grid-cols-5"
      : options.length === 4
        ? "grid-cols-4"
        : options.length === 3
          ? "grid-cols-3"
          : "grid-cols-2";
  return (
    <div>
      <p className="owner-label">{label}</p>
      <div className={`mt-2 grid gap-2 ${cols}`}>
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={`rounded-xl border px-3 py-3 text-left text-sm transition ${
                selected
                  ? "border-[#0f766e] bg-[#f0fdfa] text-[#0f766e]"
                  : "border-[#e2e8f0] text-[#475569] hover:border-[#cbd5e1]"
              }`}
              onClick={() => onChange(option.id)}
            >
              <span className="block font-semibold">{option.title}</span>
              {option.blurb ? (
                <span className="mt-1 block text-xs opacity-80">
                  {option.blurb}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="owner-label">
      {label}
      <textarea
        value={value}
        rows={4}
        onChange={(event) => onChange(event.target.value)}
        className="owner-input mt-2 resize-y"
      />
    </label>
  );
}

function ItemsEditor<T extends object>({
  heading,
  onHeading,
  items,
  onItems,
  blankItem,
  renderItem,
  showHeading = true,
}: {
  heading: string;
  onHeading: (heading: string) => void;
  items: T[];
  onItems: (items: T[]) => void;
  blankItem: T;
  renderItem: (
    item: T,
    index: number,
    update: (next: T) => void,
  ) => ReactNode;
  showHeading?: boolean;
}) {
  return (
    <div className="space-y-4">
      {showHeading ? (
        <TextField label="Section heading" value={heading} onChange={onHeading} />
      ) : null}
      {items.map((item, index) => (
        <div key={index} className="space-y-3 border border-[#e2e8f0] p-3">
          {renderItem(item, index, (next) => {
            const copy = items.slice();
            copy[index] = next;
            onItems(copy);
          })}
          <button
            type="button"
            className="text-xs text-red-700 underline underline-offset-2"
            onClick={() => onItems(items.filter((_, i) => i !== index))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="owner-btn-ghost !py-2"
        onClick={() => onItems([...items, blankItem])}
      >
        Add item
      </button>
    </div>
  );
}
