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
  prettyVariantLabel,
  sectionDisplayName,
  sectionLabel,
  attachUploadedMediaIds,
  heroVariantForMedia,
  mergeSectionMediaIds,
  variantsForEditor,
} from "@/lib/sites/section-edit";
import {
  editableNavFromHref,
  hrefFromNavLink,
  MENU_LINK_DESTINATIONS,
  type EditableNavLink,
} from "@/lib/owner/guided-beats";
import type {
  HeroVariant,
  MediaAsset,
  NavLink,
  SectionContentBlock,
  SectionType,
  SiteSection,
  SocialLinks,
  TestimonialItem,
} from "@/lib/types/website-config";
import {
  SOCIAL_ENTRIES,
  socialProfileHref,
} from "@/components/site-sections/SocialLinksList";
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
  contentBlocksFromProps,
  paragraphsFromProps,
  patchContentBlocks,
} from "@/lib/sites/section-copy";
import {
  normalizeOwnerHref,
  patchTextHrefs,
  readTextHref,
  wrapSelectionWithLink,
  wrapSelectionWithMark,
} from "@/lib/sites/text-hrefs";
import {
  TextColorPicker,
  type ThemeColorSwatches,
} from "@/components/owner/TextColorPicker";
import type { PreviewDeviceId } from "@/lib/preview/preview-viewport";
import { EditorTutorial } from "@/components/owner/EditorTutorial";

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
  /** Friendly name when the section has no custom tab title (e.g. Main front page). */
  displayTitle?: string;
  /** One-line what this page is for. */
  displayWhy?: string;
  /** Live Gemini tips for this section (from reference + preview snapshot). */
  aiTips?: string[];
  tipsBusy?: boolean;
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
  displayTitle,
  displayWhy,
  aiTips = [],
  tipsBusy = false,
  onRewriteWithAi,
  rewriting = false,
  onUploadFiles,
  uploading = false,
  onRecommendPhoneFocus,
}: SectionEditorProps) {
  const [draft, setDraft] = useState<SiteSection>(section);
  const [helpOpen, setHelpOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [focusingPhone, setFocusingPhone] = useState(false);
  const [focusHint, setFocusHint] = useState<string | null>(null);
  const [focusError, setFocusError] = useState<string | null>(null);
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const hasVideo = (draft.mediaIds ?? []).some(
    (id) => mediaById[id]?.type === "video",
  );
  const variants = variantsForEditor(draft.type, templateId, {
    hasVideo,
    currentVariant: draft.variant,
  });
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

  function commitDesktopMedia(
    nextIds: string[],
    uploadedHasVideo = false,
  ) {
    const current = draftRef.current;
    if (current.type === "hero") {
      commitDraft({
        ...current,
        mediaIds: nextIds,
        variant: heroVariantForMedia(
          current.type,
          current.variant,
          nextIds,
          mediaById,
          templateId,
          uploadedHasVideo,
        ) as HeroVariant,
      });
      return;
    }
    commitDraft({
      ...current,
      mediaIds: nextIds,
    });
  }

  function commitPhoneMedia(nextIds: string[]) {
    const current = draftRef.current;
    commitDraft({
      ...current,
      mobileMediaIds: nextIds.length > 0 ? nextIds : undefined,
    });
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
      {selectedMobileMediaIds.length > 0 &&
      selectedMediaIds.length > 0 &&
      selectedMediaIds.join() === selectedMobileMediaIds.join() ? (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-950">
          This is the same photo as Phone. Pick a different desktop photo so
          laptop, tablet, and desktop stay on the original image.
        </p>
      ) : null}
      {selectedAssets.length > 0 ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {selectedAssets[0]?.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedAssets[0].url}
              alt={selectedAssets[0].alt || "Selected"}
              className="aspect-[16/10] w-full bg-white object-contain"
            />
          ) : (
            <video
              src={selectedAssets[0]?.url}
              muted
              playsInline
              preload="metadata"
              className="aspect-[16/10] w-full bg-slate-900 object-cover"
              aria-label={selectedAssets[0]?.alt || "Video on this page"}
            />
          )}
          <p className="px-3 py-2 text-xs font-medium text-slate-700">
            Desktop, laptop &amp; tablet
            {selectedAssets.length > 1
              ? ` · ${selectedAssets.length} photos`
              : ""}
          </p>
          <div className="group px-3 pb-3">
            <QuietLinkControl
              href={
                multiMedia
                  ? readTextHref(
                      (draft.props as { mediaHrefs?: Record<string, string> })
                        .mediaHrefs,
                      selectedAssets[0].id,
                    )
                  : String(
                      (draft.props as { imageHref?: string }).imageHref ?? "",
                    )
              }
              hint="Optional: make this photo a link"
              onChange={(href) => {
                if (multiMedia) {
                  updateProps({
                    mediaHrefs: patchTextHrefs(
                      (draft.props as { mediaHrefs?: Record<string, string> })
                        .mediaHrefs,
                      selectedAssets[0].id,
                      href,
                    ),
                  });
                  return;
                }
                updateProps({
                  imageHref: normalizeOwnerHref(href) || undefined,
                });
              }}
            />
          </div>
        </div>
      ) : onUploadFiles ? (
        <label
          data-upload-button="desktop"
          className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-5 text-center hover:border-slate-400"
        >
          <span className="text-sm font-medium text-slate-800">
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
                commitDesktopMedia(
                  attachUploadedMediaIds(
                    current.mediaIds,
                    ids,
                    selected,
                    mediaById,
                    { multi: multiMedia },
                  ),
                  selected.some((file) => file.type.startsWith("video/")),
                );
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
                commitDesktopMedia(
                  attachUploadedMediaIds(
                    current.mediaIds,
                    ids,
                    selected,
                    mediaById,
                    { multi: multiMedia },
                  ),
                  selected.some((file) => file.type.startsWith("video/")),
                );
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
                    commitDesktopMedia(
                      mergeSectionMediaIds(
                        current.mediaIds,
                        id,
                        mediaById,
                        { multi: multiMedia },
                      ),
                    );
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
                    <video
                      src={asset?.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="aspect-[4/3] w-full bg-slate-900 object-cover"
                      aria-label={asset?.alt || "Video"}
                    />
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
        isPhonePreview ? "rounded-xl border border-slate-200 bg-slate-50 p-3" : ""
      }
    >
      <p className="text-sm font-medium text-slate-800">
        Phone {multiMedia ? "photos" : "photo or video"}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Its own picture or clip — tablet, laptop, and desktop stay as they are.
      </p>
      {selectedMobileMediaIds.length > 0 ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {selectedMobileAssets[0]?.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedMobileAssets[0].url}
              alt={selectedMobileAssets[0].alt || "Phone photo"}
              className="aspect-[4/3] w-full bg-white object-contain"
            />
          ) : (
            <video
              src={selectedMobileAssets[0]?.url}
              muted
              playsInline
              preload="metadata"
              className="aspect-[4/3] w-full bg-slate-900 object-cover"
              aria-label={selectedMobileAssets[0]?.alt || "Phone video"}
            />
          )}
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <p className="text-xs font-medium text-slate-700">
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
          className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-center hover:border-slate-400"
        >
          <span className="text-xs font-medium text-slate-800">
            {uploading ? "Uploading…" : "Upload a phone photo or video"}
          </span>
          <span className="mt-0.5 text-[11px] text-[#64748b]">
            Only on phones · laptop, tablet &amp; desktop stay unchanged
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
                commitPhoneMedia(
                  attachUploadedMediaIds(
                    current.mobileMediaIds,
                    ids,
                    selected,
                    mediaById,
                    { multi: multiMedia },
                  ),
                );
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
          {mediaIds.map((id) => {
              const asset = mediaById[id];
              const selected = (draft.mobileMediaIds ?? []).includes(id);
              return (
                <li key={`mobile-${id}`}>
                  <button
                    type="button"
                    onClick={() => {
                      const current = draftRef.current;
                      commitPhoneMedia(
                        mergeSectionMediaIds(
                          current.mobileMediaIds,
                          id,
                          mediaById,
                          { multi: multiMedia },
                        ),
                      );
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
                        className="aspect-[3/4] w-full object-cover"
                      />
                    ) : (
                      <video
                        src={asset?.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="aspect-[3/4] w-full bg-slate-900 object-cover"
                        aria-label={asset?.alt || "Video"}
                      />
                    )}
                    <p className="truncate px-2 py-1.5 text-left text-[11px] text-slate-600">
                      {selected ? "Phone only · " : "Tap to use · "}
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
    <div className="relative flex h-full flex-col bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-[#e2e8f0] px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-lg font-medium text-slate-900">
            {sectionDisplayName(draft, displayTitle)}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {isBlankStudio
              ? "Custom page"
              : displayWhy?.trim() || "Edit this section"}
          </p>
        </div>
        <div className="relative flex shrink-0 items-center gap-1.5">
          <>
            <button
              type="button"
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-slate-300"
              aria-expanded={tipsOpen}
              aria-haspopup="dialog"
              onClick={() => setTipsOpen((open) => !open)}
            >
              {tipsBusy && aiTips.length === 0 ? "Tips…" : "Tips"}
            </button>
            {tipsOpen ? (
              <div
                data-editor-ai-guide=""
                role="dialog"
                aria-label="Tips for this page"
                className="absolute right-0 top-[calc(100%+0.4rem)] z-30 w-[min(18rem,calc(100vw-2.5rem))] rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-800">
                    Tips for this page
                  </p>
                  <button
                    type="button"
                    className="text-xs text-slate-500 underline"
                    onClick={() => setTipsOpen(false)}
                  >
                    Close
                  </button>
                </div>
                {tipsBusy && aiTips.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">
                    Looking at this section…
                  </p>
                ) : aiTips.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
                    {aiTips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">
                    No tips yet — try this page again in a moment.
                  </p>
                )}
              </div>
            ) : null}
          </>
          <button
            type="button"
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-slate-300"
            onClick={() => setHelpOpen(true)}
          >
            How this works
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {phoneView ? (
          <div
            data-editor-device-banner="phone"
            className="border-l-2 border-slate-300 pl-3"
          >
            <p className="text-sm text-slate-800">Phone view</p>
            <p className="mt-1 text-xs text-slate-500">
              Changes here stay on phones. Other views are unchanged.
            </p>
            {phoneHasOverrides ? (
              <button
                type="button"
                className="mt-2 text-xs text-slate-600 underline"
                disabled={saving}
                onClick={() => commitDraft(clearPhoneOverrides(draftRef.current))}
              >
                Match desktop again
              </button>
            ) : null}
          </div>
        ) : (
          <div
            data-editor-device-banner="shared"
            className="border-l-2 border-slate-200 pl-3"
          >
            <p className="text-sm text-slate-800">Tablet, laptop & desktop</p>
            <p className="mt-1 text-xs text-slate-500">
              {phoneHasOverrides
                ? "Phone has its own layout. Switch to Phone to edit that."
                : "Phone uses this layout until you change it in Phone view."}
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
        {!phoneView && !isBlankStudio ? (
          <label className="owner-label">
            Layout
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
                  {prettyVariantLabel(variant)}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {isBlankStudio ? (
          <CustomPageFields
            section={viewSection}
            themeColors={themeColors}
            presentSections={presentSections}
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

        {!phoneView && onRewriteWithAi ? (
          <button
            type="button"
            className="text-xs text-slate-500 underline"
            disabled={rewriting || saving}
            onClick={() => void onRewriteWithAi()}
          >
            {rewriting ? "Rewriting…" : "Rewrite the wording"}
          </button>
        ) : null}

        {showMedia ? (
          <div
            data-editor-photos=""
            className="space-y-5 rounded-xl border border-[#e2e8f0] p-3"
          >
            <p className="text-sm font-medium text-slate-800">Photos &amp; video</p>
            <p className="text-xs text-slate-500">
              Desktop, laptop, and tablet use one picture or clip. Phone uses
              its own — picking a phone photo never puts the desktop video on
              the phone.
            </p>
            {isPhonePreview ? (
              phoneMediaBlock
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
      <EditorTutorial open={helpOpen} onClose={() => setHelpOpen(false)} />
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
      <p className="text-sm font-medium text-slate-800">Size and place</p>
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

function bindTextHref(
  hrefs: Record<string, string> | undefined,
  key: string,
  onChangeProps: (patch: Record<string, unknown>) => void,
) {
  return {
    href: readTextHref(hrefs, key),
    onHrefChange: (href: string) =>
      onChangeProps({ textHrefs: patchTextHrefs(hrefs, key, href) }),
  };
}

/** One optional URL under copy or a photo. Empty = not a link. */
function QuietLinkControl({
  href = "",
  onChange,
}: {
  href?: string;
  onChange?: (href: string) => void;
  hint?: string;
}) {
  return (
    <label className="mt-1 flex items-center gap-2">
      <span className="w-9 shrink-0 text-[11px] font-normal text-[#94a3b8]">
        Link
      </span>
      <input
        className="owner-input !mt-0 !py-1 text-xs"
        value={href}
        placeholder="optional"
        aria-label="Optional link"
        onChange={(event) => onChange?.(event.target.value)}
        onBlur={(event) =>
          onChange?.(normalizeOwnerHref(event.target.value))
        }
      />
    </label>
  );
}

/**
 * Highlight a word, then italic / underline / paste a URL.
 * Keeps the word even after you click the toolbar (selection would otherwise collapse).
 */
function InlineCopyEditor({
  value,
  onChange,
  placeholder,
  multiline = false,
  onClearWholeHref,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  onClearWholeHref?: () => void;
}) {
  const areaRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const bindArea = (el: HTMLTextAreaElement | HTMLInputElement | null) => {
    areaRef.current = el;
  };
  const selRef = useRef({ start: 0, end: 0 });
  const [draft, setDraft] = useState("");
  const [picked, setPicked] = useState("");

  function rememberSelection() {
    const el = areaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end <= start) return;
    selRef.current = { start, end };
    setPicked(el.value.slice(start, end));
  }

  function commit(next: string) {
    if (next === value) return false;
    onChange(next);
    onClearWholeHref?.();
    setDraft("");
    setPicked("");
    return true;
  }

  function applyHref(raw: string) {
    commit(
      wrapSelectionWithLink(
        value,
        selRef.current.start,
        selRef.current.end,
        raw,
      ),
    );
  }

  function applyMark(mark: "italic" | "underline") {
    commit(
      wrapSelectionWithMark(
        value,
        selRef.current.start,
        selRef.current.end,
        mark,
      ),
    );
  }

  const word = picked.trim();
  const fieldClass = multiline
    ? "owner-input min-h-[72px]"
    : "owner-input";

  return (
    <div>
      {multiline ? (
        <textarea
          ref={bindArea}
          className={fieldClass}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onSelect={rememberSelection}
          onKeyUp={rememberSelection}
          onMouseUp={rememberSelection}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
              event.preventDefault();
              rememberSelection();
              linkRef.current?.focus();
            }
          }}
        />
      ) : (
        <input
          ref={bindArea}
          className={fieldClass}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onSelect={rememberSelection}
          onKeyUp={rememberSelection}
          onMouseUp={rememberSelection}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
              event.preventDefault();
              rememberSelection();
              linkRef.current?.focus();
            }
          }}
        />
      )}
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e2e8f0] text-xs italic text-[#475569] hover:bg-[#f8fafc]"
          aria-label="Italic highlighted word"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => applyMark("italic")}
        >
          I
        </button>
        <button
          type="button"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e2e8f0] text-xs underline text-[#475569] hover:bg-[#f8fafc]"
          aria-label="Underline highlighted word"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => applyMark("underline")}
        >
          U
        </button>
        <label className="flex min-w-[10rem] flex-1 items-center gap-2">
          <span className="w-9 shrink-0 text-[11px] font-normal text-[#94a3b8]">
            Link
          </span>
          <input
            ref={linkRef}
            className="owner-input !mt-0 !py-1 text-xs"
            value={draft}
            placeholder={word ? `URL for “${word}”` : "highlight a word first"}
            aria-label="Link for the highlighted word"
            onChange={(event) => setDraft(event.target.value)}
            onPaste={(event) => {
              const pasted = event.clipboardData.getData("text");
              if (word && pasted.trim()) {
                event.preventDefault();
                applyHref(pasted);
              }
            }}
            onBlur={() => {
              if (draft.trim()) applyHref(draft);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyHref(draft);
              }
            }}
          />
        </label>
      </div>
      <p className="mt-1 text-[11px] text-slate-400">
        Select a word, then italic, underline, or paste a URL.
      </p>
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
  href: _href,
  onHrefChange,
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
  href?: string;
  onHrefChange?: (href: string) => void;
}) {
  return (
    <div className="group">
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
      <InlineCopyEditor
        value={value}
        multiline={multiline}
        placeholder={
          multiline ? "Optional line under the heading" : undefined
        }
        onChange={onChange}
        onClearWholeHref={
          onHrefChange ? () => onHrefChange("") : undefined
        }
      />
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
  presentSections,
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
    contentBlocks?: SectionContentBlock[];
    textHrefs?: Record<string, string>;
  };
  themeColors: ThemeColorSwatches;
  autoColorPreview?: "ink" | "white";
  onChange: (patch: Record<string, unknown>) => void;
  headingHint?: string;
  subheadingHint?: string;
  showVerticalOffset?: boolean;
  showStoryCopy?: boolean;
  presentSections?: SiteSection[];
}) {
  const blocks = contentBlocksFromProps({
    contentBlocks: typography?.contentBlocks,
    paragraphs,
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
        href={readTextHref(typography?.textHrefs, "titleText")}
        onHrefChange={(href) =>
          onChange({
            textHrefs: patchTextHrefs(typography?.textHrefs, "titleText", href),
          })
        }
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
        hint={headingHint ?? "Large line on the page."}
        href={readTextHref(typography?.textHrefs, "heading")}
        onHrefChange={(href) =>
          onChange({
            textHrefs: patchTextHrefs(typography?.textHrefs, "heading", href),
          })
        }
      />
      <CopyFieldWithColor
        label="Subheading"
        value={subheading}
        onChange={(value) => onChange({ subheading: value })}
        color={typography?.subheadingColor}
        onColorChange={(value) => onChange({ subheadingColor: value })}
        themeColors={themeColors}
        autoColorPreview={autoColorPreview}
        hint={
          subheadingHint ?? "Smaller line under the heading. Select a word to add a link."
        }
        multiline
        href={readTextHref(typography?.textHrefs, "subheading")}
        onHrefChange={(href) =>
          onChange({
            textHrefs: patchTextHrefs(typography?.textHrefs, "subheading", href),
          })
        }
      />
      <ContentBlockListFields
        blocks={blocks}
        destinations={destinationsOnSite(presentSections)}
        themeColors={themeColors}
        autoColorPreview={autoColorPreview}
        onChange={(next) => onChange(patchContentBlocks(next))}
      />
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
        showBodySize
        onChange={onChange}
      />
    </div>
  );
}

function ContentBlockListFields({
  blocks,
  destinations,
  themeColors,
  autoColorPreview = "ink",
  onChange,
}: {
  blocks: SectionContentBlock[];
  destinations: ReturnType<typeof destinationsOnSite>;
  themeColors: ThemeColorSwatches;
  autoColorPreview?: "ink" | "white";
  onChange: (next: SectionContentBlock[]) => void;
}) {
  const rows = blocks.length ? blocks : [{ kind: "paragraph" as const, text: "" }];

  function update(index: number, patch: Partial<SectionContentBlock>) {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <div>
        <span className="text-sm font-medium text-[#0f172a]">
          Extra copy & buttons
        </span>
        <p className="mt-1 text-xs text-[#64748b]">
          Add paragraphs or buttons. Each one has its own size, alignment,
          color, and Left↔Right position.
        </p>
      </div>
      {rows.map((block, index) => {
        const href = block.href ?? "";
        const destMatch =
          destinations.find((dest) => `#${dest.sectionId}` === href) ??
          destinations.find((dest) => `#${dest.type}_01` === href);
        return (
          <div
            key={`${block.kind}-${index}`}
            className="space-y-2 rounded-xl border border-[#e2e8f0] bg-white p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <ChoiceRow
                label={block.kind === "button" ? "Button" : "Paragraph"}
                value={block.kind}
                options={[
                  { id: "paragraph", title: "Paragraph" },
                  { id: "button", title: "Button" },
                ]}
                onChange={(kind) =>
                  update(index, {
                    kind,
                    href: kind === "button" ? block.href ?? "#hero_01" : undefined,
                    style: kind === "button" ? block.style ?? "solid" : undefined,
                  })
                }
              />
              <button
                type="button"
                className="owner-btn-secondary h-9 shrink-0 !px-2 text-xs"
                onClick={() => {
                  const next = rows.filter((_, i) => i !== index);
                  onChange(next.length ? next : [{ kind: "paragraph", text: "" }]);
                }}
              >
                Remove
              </button>
            </div>
            {block.kind === "button" ? (
              <>
                <TextField
                  label="Button label"
                  value={block.text ?? ""}
                  onChange={(text) => update(index, { text })}
                />
                <label className="owner-label">
                  Button goes to
                  <select
                    className="owner-input mt-2"
                    value={destMatch ? destOptionValue(destMatch) : href}
                    onChange={(event) => {
                      const dest = destinations.find(
                        (item) => destOptionValue(item) === event.target.value,
                      );
                      update(index, {
                        href: dest
                          ? `#${dest.sectionId ?? `${dest.type}_01`}`
                          : event.target.value,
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
                <CtaStyleField
                  label="Button look"
                  value={block.style === "ghost" ? "ghost" : "solid"}
                  onChange={(style) => update(index, { style })}
                />
              </>
            ) : (
              <InlineCopyEditor
                value={block.text ?? ""}
                placeholder={`Paragraph ${index + 1}`}
                multiline
                onChange={(text) => update(index, { text })}
              />
            )}
            <AlignChoice
              label="Align this"
              value={block.align}
              fallback="left"
              onChange={(align) => update(index, { align })}
            />
            <SliderField
              label={block.kind === "button" ? "Button size" : "Size"}
              value={normalizeTextSizeScale(block.size, 4)}
              min={1}
              max={TEXT_SIZE_SCALE_MAX}
              leftHint="Small"
              rightHint="Large"
              onChange={(size) => update(index, { size })}
            />
            <FontSelect
              label="Font"
              value={normalizeSiteFontId(block.font, "source-sans")}
              onChange={(font) => update(index, { font })}
            />
            {block.kind === "button" ? (
              <ButtonPaintFields
                themeColors={themeColors}
                autoPreview={autoColorPreview}
                text={block.color}
                fill={block.backgroundColor}
                onText={(color) => update(index, { color })}
                onFill={(backgroundColor) => update(index, { backgroundColor })}
              />
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#0f172a]">Color</span>
                <TextColorPicker
                  label="Block color"
                  value={block.color}
                  theme={themeColors}
                  autoPreview={autoColorPreview}
                  variant="inline"
                  onChange={(color) => update(index, { color })}
                />
              </div>
            )}
            <SliderField
              label="Left ← → Right"
              value={normalizeOffset(block.offsetX, 50)}
              min={0}
              max={100}
              leftHint="Left"
              rightHint="Right"
              onChange={(offsetX) => update(index, { offsetX })}
            />
            <SliderField
              label="Up ← → Down"
              value={normalizeOffset(block.offsetY, 50)}
              min={0}
              max={100}
              leftHint="Up"
              rightHint="Down"
              onChange={(offsetY) => update(index, { offsetY })}
            />
          </div>
        );
      })}
      <div className="flex gap-2">
        <button
          type="button"
          className="owner-btn-secondary flex-1 !py-2 text-sm"
          onClick={() => onChange([...rows, { kind: "paragraph", text: "" }])}
        >
          Add paragraph
        </button>
        <button
          type="button"
          className="owner-btn-secondary flex-1 !py-2 text-sm"
          onClick={() =>
            onChange([
              ...rows,
              { kind: "button", text: "Learn more", href: "#hero_01", style: "solid" },
            ])
          }
        >
          Add button
        </button>
      </div>
    </div>
  );
}

function CustomPageFields({
  section,
  themeColors,
  presentSections,
  onChangeProps,
  onAutoPhoneFocus,
  focusingPhone = false,
  focusHint = null,
  focusError = null,
}: {
  section: SiteSection;
  themeColors: ThemeColorSwatches;
  presentSections?: SiteSection[];
  onChangeProps: (patch: Record<string, unknown>) => void;
  onAutoPhoneFocus?: () => void;
  focusingPhone?: boolean;
  focusHint?: string | null;
  focusError?: string | null;
}) {
  const props = section.props as {
    heading?: string;
    subheading?: string;
    titleText?: string;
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
        titleText={props.titleText ?? ""}
        typography={props}
        themeColors={themeColors}
        presentSections={presentSections}
        autoColorPreview="white"
        showVerticalOffset
        showStoryCopy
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

function ButtonPaintFields({
  label = "Button colors",
  themeColors,
  autoPreview = "ink",
  text,
  fill,
  onText,
  onFill,
}: {
  label?: string;
  themeColors: ThemeColorSwatches;
  autoPreview?: "ink" | "white";
  text?: string;
  fill?: string;
  onText: (value: string) => void;
  onFill: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        <TextColorPicker
          label="Button text"
          triggerLabel="Text"
          value={text}
          theme={themeColors}
          autoPreview={autoPreview}
          variant="inline"
          onChange={onText}
        />
        <TextColorPicker
          label="Button fill"
          triggerLabel="Fill"
          value={fill}
          theme={themeColors}
          autoPreview={autoPreview}
          variant="inline"
          onChange={onFill}
        />
      </div>
    </div>
  );
}

function NavbarCtaFields({
  ctaLabel,
  ctaHref,
  ctaSize,
  brandSize,
  ctaColor,
  ctaBackgroundColor,
  destinations,
  themeColors,
  onChangeProps,
}: {
  ctaLabel?: string;
  ctaHref?: string;
  ctaSize?: number;
  brandSize?: number;
  ctaColor?: string;
  ctaBackgroundColor?: string;
  destinations: ReturnType<typeof destinationsOnSite>;
  themeColors: ThemeColorSwatches;
  onChangeProps: (patch: Record<string, unknown>) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-sm font-medium text-slate-800">Top-right button</p>
      <p className="text-xs text-slate-500">
        Separate from menu links. Change the label and where it goes.
      </p>
      <TextField
        label="Button label"
        value={ctaLabel ?? ""}
        onChange={(value) => onChangeProps({ ctaLabel: value })}
      />
      <label className="owner-label">
        Button goes to
        <select
          className="owner-input"
          value={(() => {
            const current = editableNavFromHref(
              ctaLabel ?? "Home",
              ctaHref ?? "#hero_01",
            ).target;
            const byId = destinations.find(
              (dest) => dest.sectionId === current,
            );
            if (byId) return destOptionValue(byId);
            const byType = destinations.find((dest) => dest.type === current);
            return destOptionValue(
              byType ?? destinations[0] ?? { type: "hero" },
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
              ctaLabel: ctaLabel?.trim() ? ctaLabel : dest.defaultButton,
            });
          }}
        >
          {destinations.map((dest) => (
            <option key={destOptionValue(dest)} value={destOptionValue(dest)}>
              {dest.label}
            </option>
          ))}
        </select>
      </label>
      <SliderField
        label="Button word height"
        value={normalizeTextSizeScale(
          ctaSize,
          normalizeTextSizeScale(brandSize, 5),
        )}
        min={1}
        max={TEXT_SIZE_SCALE_MAX}
        leftHint="Short"
        rightHint="Tall"
        onChange={(value) => onChangeProps({ ctaSize: value })}
      />
      <ButtonPaintFields
        themeColors={themeColors}
        autoPreview="ink"
        text={ctaColor}
        fill={ctaBackgroundColor}
        onText={(value) => onChangeProps({ ctaColor: value })}
        onFill={(value) => onChangeProps({ ctaBackgroundColor: value })}
      />
    </div>
  );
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
    case "navbar": {
      const navbarCtaFields = (
        <NavbarCtaFields
          ctaLabel={section.props.ctaLabel}
          ctaHref={section.props.ctaHref}
          ctaSize={section.props.ctaSize}
          brandSize={section.props.brandSize}
          ctaColor={section.props.ctaColor}
          ctaBackgroundColor={section.props.ctaBackgroundColor}
          destinations={destinations}
          themeColors={themeColors}
          onChangeProps={onChangeProps}
        />
      );
      return (
        <>
          <TextField
            label="Brand name"
            value={section.props.brandName ?? ""}
            onChange={(value) => onChangeProps({ brandName: value })}
          />
          <div className="space-y-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-sm font-medium text-slate-800">Size and font</p>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-800">
                Menu link color
              </span>
              <TextColorPicker
                label="Menu link"
                triggerLabel="Color"
                value={section.props.linkColor}
                theme={themeColors}
                autoPreview="ink"
                variant="inline"
                onChange={(value) => onChangeProps({ linkColor: value })}
              />
            </div>
          </div>
          <div className="space-y-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-sm font-medium text-slate-800">Placement</p>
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
          {navbarCtaFields}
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
    }
    case "hero":
      return (
        <>
          <label className="owner-label">
            Eyebrow
            <div className="mt-2">
              <InlineCopyEditor
                value={section.props.eyebrow ?? ""}
                onChange={(value) => onChangeProps({ eyebrow: value })}
                onClearWholeHref={() =>
                  onChangeProps({
                    textHrefs: patchTextHrefs(
                      section.props.textHrefs,
                      "eyebrow",
                      "",
                    ),
                  })
                }
              />
            </div>
          </label>
          <CopyFieldWithColor
            label="Heading"
            value={section.props.headline}
            onChange={(value) => onChangeProps({ headline: value })}
            color={section.props.headingColor}
            onColorChange={(value) => onChangeProps({ headingColor: value })}
            themeColors={themeColors}
            autoColorPreview="white"
            href={readTextHref(section.props.textHrefs, "headline")}
            onHrefChange={(href) =>
              onChangeProps({
                textHrefs: patchTextHrefs(section.props.textHrefs, "headline", href),
              })
            }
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
            href={readTextHref(section.props.textHrefs, "subheadline")}
            onHrefChange={(href) =>
              onChangeProps({
                textHrefs: patchTextHrefs(
                  section.props.textHrefs,
                  "subheadline",
                  href,
                ),
              })
            }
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
          <SliderField
            label="Main button size"
            value={normalizeTextSizeScale(section.props.ctaSize, 5)}
            min={1}
            max={TEXT_SIZE_SCALE_MAX}
            leftHint="Small"
            rightHint="Large"
            onChange={(value) => onChangeProps({ ctaSize: value })}
          />
          <ButtonPaintFields
            label="Main button colors"
            themeColors={themeColors}
            autoPreview="white"
            text={section.props.ctaColor}
            fill={section.props.ctaBackgroundColor}
            onText={(value) => onChangeProps({ ctaColor: value })}
            onFill={(value) => onChangeProps({ ctaBackgroundColor: value })}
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
          <ButtonPaintFields
            label="Second button colors"
            themeColors={themeColors}
            autoPreview="white"
            text={section.props.secondaryCtaColor}
            fill={section.props.secondaryCtaBackgroundColor}
            onText={(value) => onChangeProps({ secondaryCtaColor: value })}
            onFill={(value) =>
              onChangeProps({ secondaryCtaBackgroundColor: value })
            }
          />
          <SliderField
            label="Second button size"
            value={normalizeTextSizeScale(
              section.props.secondaryCtaSize,
              normalizeTextSizeScale(section.props.ctaSize, 5),
            )}
            min={1}
            max={TEXT_SIZE_SCALE_MAX}
            leftHint="Small"
            rightHint="Large"
            onChange={(value) => onChangeProps({ secondaryCtaSize: value })}
          />
          <ContentBlockListFields
            blocks={contentBlocksFromProps(section.props)}
            destinations={destinations}
            themeColors={themeColors}
            autoColorPreview="white"
            onChange={(next) => onChangeProps(patchContentBlocks(next))}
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
            presentSections={presentSections}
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
            presentSections={presentSections}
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
            presentSections={presentSections}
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
            presentSections={presentSections}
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
            presentSections={presentSections}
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
            presentSections={presentSections}
            showVerticalOffset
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
          <SliderField
            label="Button size"
            value={normalizeTextSizeScale(section.props.ctaSize, 5)}
            min={1}
            max={TEXT_SIZE_SCALE_MAX}
            leftHint="Small"
            rightHint="Large"
            onChange={(value) => onChangeProps({ ctaSize: value })}
          />
          <ButtonPaintFields
            themeColors={themeColors}
            autoPreview="ink"
            text={section.props.ctaColor}
            fill={section.props.ctaBackgroundColor}
            onText={(value) => onChangeProps({ ctaColor: value })}
            onFill={(value) => onChangeProps({ ctaBackgroundColor: value })}
          />
        </>
      );
    case "contact":
      return (
        <>
          <SectionCopyFields
            heading={section.props.heading ?? ""}
            subheading={section.props.subheading ?? ""}
            titleText={section.props.titleText ?? ""}
            typography={section.props}
            themeColors={themeColors}
            presentSections={presentSections}
            showVerticalOffset
            showStoryCopy
            onChange={onChangeProps}
          />
          <TextField
            label="Address"
            value={section.props.address ?? ""}
            onChange={(value) => onChangeProps({ address: value })}
            {...bindTextHref(section.props.textHrefs, "address", onChangeProps)}
          />
          <TextField
            label="Phone"
            value={section.props.phone ?? ""}
            onChange={(value) => onChangeProps({ phone: value })}
            {...bindTextHref(section.props.textHrefs, "phone", onChangeProps)}
          />
          <TextField
            label="Email"
            value={section.props.email ?? ""}
            onChange={(value) => onChangeProps({ email: value })}
            {...bindTextHref(section.props.textHrefs, "email", onChangeProps)}
          />
          <TextField
            label="Hours"
            value={section.props.hours ?? ""}
            onChange={(value) => onChangeProps({ hours: value })}
            {...bindTextHref(section.props.textHrefs, "hours", onChangeProps)}
          />
          <SocialFields
            social={section.props.social}
            onChange={(social) => onChangeProps({ social })}
          />
        </>
      );
    case "footer": {
      const contact = presentSections?.find((item) => item.type === "contact");
      const fromContact = (contact?.props ?? {}) as {
        address?: string;
        phone?: string;
        email?: string;
        hours?: string;
      };
      return (
        <>
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-medium text-slate-800">Details</p>
            <p className="text-xs text-slate-500">
              Location, phone, email, and hours. Empty fields copy from Visit
              if that page has them.
            </p>
            <TextField
              label="Location"
              value={section.props.address || fromContact.address || ""}
              onChange={(value) => onChangeProps({ address: value })}
              {...bindTextHref(section.props.textHrefs, "address", onChangeProps)}
            />
            <TextField
              label="Phone"
              value={section.props.phone || fromContact.phone || ""}
              onChange={(value) => onChangeProps({ phone: value })}
              {...bindTextHref(section.props.textHrefs, "phone", onChangeProps)}
            />
            <TextField
              label="Email"
              value={section.props.email || fromContact.email || ""}
              onChange={(value) => onChangeProps({ email: value })}
              {...bindTextHref(section.props.textHrefs, "email", onChangeProps)}
            />
            <TextField
              label="Hours"
              value={section.props.hours || fromContact.hours || ""}
              onChange={(value) => onChangeProps({ hours: value })}
              {...bindTextHref(section.props.textHrefs, "hours", onChangeProps)}
            />
            <SocialFields
              social={section.props.social}
              onChange={(social) => onChangeProps({ social })}
            />
          </div>
          <TextField
            label="Brand name"
            value={section.props.brandName ?? ""}
            onChange={(value) => onChangeProps({ brandName: value })}
            {...bindTextHref(section.props.textHrefs, "brandName", onChangeProps)}
          />
          <TextField
            label="Tagline"
            value={section.props.tagline ?? ""}
            onChange={(value) => onChangeProps({ tagline: value })}
            {...bindTextHref(section.props.textHrefs, "tagline", onChangeProps)}
          />
          <SliderField
            label="Section height"
            value={normalizeSectionHeight(section.props.sectionHeight, 1)}
            min={1}
            max={10}
            leftHint="Short"
            rightHint="Tall"
            onChange={(value) => onChangeProps({ sectionHeight: value })}
          />
          <div className="space-y-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-sm font-medium text-slate-800">Place on the footer</p>
            <p className="text-[11px] text-[#64748b]">
              0 / 0 is the top-left of the page footer, 100 / 100 is the
              bottom-right. Brand and details move separately across that whole
              area.
            </p>
            <SliderField
              label="Brand Left ← → Right"
              value={normalizeOffset(
                section.props.brandOffsetX,
                section.variant === "mega-columns" ? 14 : 50,
              )}
              min={0}
              max={100}
              leftHint="Left"
              rightHint="Right"
              onChange={(value) => onChangeProps({ brandOffsetX: value })}
            />
            <SliderField
              label="Brand Up ← → Down"
              value={normalizeOffset(
                section.props.brandOffsetY,
                section.variant === "mega-columns" ? 38 : 22,
              )}
              min={0}
              max={100}
              leftHint="Top"
              rightHint="Bottom"
              onChange={(value) => onChangeProps({ brandOffsetY: value })}
            />
            <SliderField
              label="Details Left ← → Right"
              value={normalizeOffset(
                section.props.textOffsetX,
                section.variant === "mega-columns" ? 78 : 50,
              )}
              min={0}
              max={100}
              leftHint="Left"
              rightHint="Right"
              onChange={(value) => onChangeProps({ textOffsetX: value })}
            />
            <SliderField
              label="Details Up ← → Down"
              value={normalizeOffset(
                section.props.textOffsetY,
                section.variant === "mega-columns" ? 52 : 68,
              )}
              min={0}
              max={100}
              leftHint="Top"
              rightHint="Bottom"
              onChange={(value) => onChangeProps({ textOffsetY: value })}
            />
          </div>
          <div className="space-y-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
            <p className="text-sm font-medium text-slate-800">Size and font</p>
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
              label="Details size"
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
              label="Details font"
              value={normalizeSiteFontId(section.props.linkFont, "source-sans")}
              onChange={(value) => onChangeProps({ linkFont: value })}
            />
          </div>
          <TextField
            label="Copyright"
            value={section.props.copyright ?? ""}
            onChange={(value) => onChangeProps({ copyright: value })}
            {...bindTextHref(section.props.textHrefs, "copyright", onChangeProps)}
          />
        </>
      );
    }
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
              <p className="text-xs font-medium text-slate-600">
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
        Paste a profile URL or just the username — we turn it into a real
        link. Leave blank to hide.
      </p>
      {SOCIAL_ENTRIES.map(({ key, label, placeholder }) => {
        const raw = social?.[key] ?? "";
        const href = raw.trim() ? socialProfileHref(key, raw) : "";
        return (
          <TextField
            key={key}
            label={label}
            value={raw}
            placeholder={placeholder}
            hint={href ? `Opens ${href}` : undefined}
            onChange={(value) => update(key, value)}
            onBlur={() => {
              if (!raw.trim() || raw.trim() === href) return;
              update(key, href);
            }}
          />
        );
      })}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  onBlur,
  hint,
  placeholder,
  href,
  onHrefChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  hint?: string;
  placeholder?: string;
  href?: string;
  onHrefChange?: (href: string) => void;
}) {
  return (
    <label className="owner-label group">
      {label}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className="owner-input mt-2"
      />
      {onHrefChange ? (
        <QuietLinkControl href={href} onChange={onHrefChange} />
      ) : null}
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
