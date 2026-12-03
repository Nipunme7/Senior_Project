"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DeviceSitePreview } from "@/components/owner/DeviceSitePreview";
import { SectionEditor } from "@/components/owner/SectionEditor";
import { StudioTutorial } from "@/components/owner/StudioTutorial";
import {
  applyPropsPatch,
  sectionForDevice,
} from "@/lib/sites/mobile-overrides";
import {
  ADDABLE_SECTION_TYPES,
  CUSTOM_PAGE_SECTION_TYPE,
  studioBeatsForSections,
  type GuidedBeat,
} from "@/lib/owner/guided-beats";
import {
  PREVIEW_VIEWPORTS,
  type PreviewDeviceId,
} from "@/lib/preview/preview-viewport";
import type {
  StudioCoachPlan,
  StudioCoachStep,
} from "@/lib/owner/studio-coach";
import type { StudioTutorialTarget } from "@/lib/owner/studio-tutorial";
import {
  MEDIA_SECTION_TYPES,
  PROTECTED_SECTION_TYPES,
  sectionDisplayName,
} from "@/lib/sites/section-edit";
import type {
  MediaAsset,
  SectionType,
  SiteSection,
  WebsiteConfig,
} from "@/lib/types/website-config";

interface SectionStudioProps {
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
  activeSectionId: string;
  busy?: boolean;
  uploading?: boolean;
  onSelectSection: (sectionId: string) => void;
  onDraftChange: (section: SiteSection) => void;
  onSaveSection: (section: SiteSection) => void | Promise<void>;
  onRegenerate: () => void | Promise<void>;
  onUploadFiles?: (files: File[]) => void | Promise<string[] | void>;
  onContinue: () => void;
  canContinue: boolean;
  referenceTips?: string[];
  guideExtra?: React.ReactNode;
  onBack?: () => void;
  onRecommendPhoneFocus?: (input: {
    imageDataUrl: string;
    sectionType: string;
  }) => Promise<{
    imagePosition: "top" | "center" | "bottom";
    rationale?: string;
  }>;
  /** Add a catalog section — ready-made template or blank canvas. */
  onAddSection?: (input: {
    type: SectionType;
    sectionName?: string;
    fill?: "ready" | "blank";
    afterSectionId?: string | null;
  }) => void | Promise<void>;
  /** Remove an addable section (not navbar/hero/footer). */
  onDeleteSection?: (sectionId: string) => void | Promise<void>;
  /** Move a content section one slot up (−1) or down (+1). */
  onMoveSection?: (sectionId: string, direction: -1 | 1) => void;
  addingSection?: boolean;
  onUndo?: () => void;
  onReset?: () => void;
  canUndo?: boolean;
  canReset?: boolean;
  /** Bumps SectionEditor remount after undo/reset. */
  historyEpoch?: number;
  /** In-studio flash (page status sits under the full-screen overlay). */
  notice?: string | null;
  onDismissNotice?: () => void;
  /** Gold-path coaching from brief + reference (advice only). */
  coachPlan?: StudioCoachPlan | null;
}

function beatForSection(
  beats: GuidedBeat[],
  section: SiteSection | undefined,
): GuidedBeat | undefined {
  if (!section) return undefined;
  return beats.find((beat) => beat.type === section.type);
}

/**
 * Full-viewport preview with a thin toolbar. Guidance lives in the side drawer
 * so it never covers the site.
 */
export function SectionStudio({
  config,
  mediaById,
  activeSectionId,
  busy = false,
  uploading = false,
  onSelectSection,
  onDraftChange,
  onSaveSection,
  onRegenerate,
  onUploadFiles,
  onContinue,
  canContinue,
  referenceTips = [],
  guideExtra,
  onBack,
  onRecommendPhoneFocus,
  onAddSection,
  onDeleteSection,
  onMoveSection,
  addingSection = false,
  onUndo,
  onReset,
  canUndo = false,
  canReset = false,
  historyEpoch = 0,
  notice = null,
  onDismissNotice,
  coachPlan = null,
}: SectionStudioProps) {
  // Start closed so the full site is visible immediately.
  const [editorOpen, setEditorOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState(Boolean(coachPlan?.steps.length));
  const [coachIndex, setCoachIndex] = useState(0);
  const coachPlanKey = coachPlan?.steps.map((step) => step.id).join("|") ?? "";
  const [openedCoachKey, setOpenedCoachKey] = useState(coachPlanKey);
  if (coachPlanKey && coachPlanKey !== openedCoachKey) {
    setOpenedCoachKey(coachPlanKey);
    setCoachOpen(true);
    setCoachIndex(0);
  }
  const [addOpen, setAddOpen] = useState(false);
  const [addType, setAddType] = useState<SectionType>(
    ADDABLE_SECTION_TYPES[0]?.type ?? "about",
  );
  const [addFill, setAddFill] = useState<"ready" | "blank">("ready");
  const [addSectionName, setAddSectionName] = useState("");
  const [addAfterId, setAddAfterId] = useState<string>("");
  const [previewMode, setPreviewMode] = useState<PreviewDeviceId>("desktop");
  /** Bumped when AI rewrite finishes so SectionEditor reloads from parent. */
  const [editorSyncEpoch, setEditorSyncEpoch] = useState(0);
  const wasRewritingRef = useRef(false);
  const [tutorialForceOpen, setTutorialForceOpen] = useState(false);
  const [tutorialTarget, setTutorialTarget] =
    useState<StudioTutorialTarget | null>(null);

  function tutorialClass(target: StudioTutorialTarget) {
    return tutorialTarget === target ? "studio-tutorial-spotlight" : "";
  }

  const coachStep: StudioCoachStep | null =
    coachPlan && coachPlan.steps.length > 0
      ? coachPlan.steps[
          Math.min(Math.max(coachIndex, 0), coachPlan.steps.length - 1)
        ]
      : null;

  function runCoachStep(step: StudioCoachStep) {
    const existing = config.sections.find(
      (section) => section.type === step.sectionType,
    );
    if (existing) {
      onSelectSection(existing.id);
      setEditorOpen(true);
      return;
    }
    if (step.action === "add" && onAddSection) {
      setAddType(step.sectionType);
      const meta = ADDABLE_SECTION_TYPES.find(
        (item) => item.type === step.sectionType,
      );
      void (async () => {
        await onAddSection({
          type: step.sectionType,
          fill: "ready",
          sectionName: meta?.defaultButton,
        });
        setAddOpen(false);
        setEditorOpen(true);
      })();
    }
  }

  const sectionTypes = useMemo(
    () => config.sections.map((section) => section.type as SectionType),
    [config.sections],
  );
  const beats = useMemo(
    () => studioBeatsForSections(sectionTypes),
    [sectionTypes],
  );
  const studioSections = useMemo(
    () =>
      config.sections.filter((section) =>
        beats.some((beat) => beat.type === section.type),
      ),
    [config.sections, beats],
  );
  const active =
    studioSections.find((section) => section.id === activeSectionId) ??
    studioSections[0];
  const guide = beatForSection(beats, active);
  const mediaCount = active?.mediaIds?.length ?? 0;
  // Photos button: the active section if it can hold photos, otherwise the
  // first photo section in the studio. Keeps uploads one click away.
  const photoTarget =
    (active && MEDIA_SECTION_TYPES.has(active.type) ? active : null) ??
    studioSections.find((section) => MEDIA_SECTION_TYPES.has(section.type)) ??
    null;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (wasRewritingRef.current && !busy) {
      setEditorSyncEpoch((value) => value + 1);
    }
    wasRewritingRef.current = Boolean(busy);
  }, [busy]);

  const mediaFitSection =
    active?.type === "hero" || active?.type === "about" ? active : null;
  const heroSection = active?.type === "hero" ? active : null;
  // Quick controls are device-aware: on Phone they show + edit the phone-only
  // layer (mobileProps); on tablet/laptop/desktop they edit shared props only.
  const heroView = heroSection ? sectionForDevice(heroSection, previewMode) : null;
  const mediaFitView = mediaFitSection
    ? sectionForDevice(mediaFitSection, previewMode)
    : null;
  const heroProps = (heroView?.props ?? {}) as {
    bottomFade?: string;
    mediaVeil?: string;
    imageFit?: string;
  };
  const mediaFitProps = (mediaFitView?.props ?? {}) as {
    imageFit?: string;
  };
  function patchHeroBottomFade(next: "none" | "soft") {
    if (!heroSection) return;
    onDraftChange(
      applyPropsPatch(heroSection, { bottomFade: next }, previewMode),
    );
  }

  function patchHeroMediaVeil(next: "none" | "light" | "medium" | "heavy") {
    if (!heroSection) return;
    onDraftChange(
      applyPropsPatch(heroSection, { mediaVeil: next }, previewMode),
    );
  }

  function patchImageFit(next: "contain" | "cover") {
    if (!mediaFitSection) return;
    onDraftChange(
      applyPropsPatch(mediaFitSection, { imageFit: next }, previewMode),
    );
  }

  const currentMediaVeil =
    heroProps.mediaVeil === "none" ||
    heroProps.mediaVeil === "light" ||
    heroProps.mediaVeil === "medium" ||
    heroProps.mediaVeil === "heavy"
      ? heroProps.mediaVeil
      : "light";
  const currentImageFit =
    mediaFitProps.imageFit === "cover" || mediaFitProps.imageFit === "contain"
      ? mediaFitProps.imageFit
      : "contain";

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0f172a]">
      {/* Thin solid chrome — no blur fog over the preview */}
      <header className="z-40 shrink-0 border-b border-[#e2e8f0] bg-white text-[#0f172a]">
        <div className="flex h-12 items-center gap-2 px-3 sm:px-4">
          {onBack ? (
            <button
              type="button"
              className="shrink-0 rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1]"
              onClick={onBack}
            >
              Back
            </button>
          ) : null}

          <div className="flex shrink-0 overflow-hidden rounded-md border border-[#0f172a]">
            {PREVIEW_VIEWPORTS.map((viewport, index) => (
              <button
                key={viewport.id}
                type="button"
                className={`px-2.5 py-1 text-xs transition sm:px-3 ${
                  index > 0 ? "border-l border-[#0f172a]/20" : ""
                } ${
                  previewMode === viewport.id
                    ? "bg-[#0f172a] font-medium text-white"
                    : "bg-white text-[#475569] hover:bg-[#f8fafc]"
                }`}
                onClick={() => setPreviewMode(viewport.id)}
              >
                {viewport.label}
              </button>
            ))}
          </div>

          <div
            className={`flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto rounded-md ${tutorialClass("sections")}`}
          >
            {studioSections.map((section) => {
              const beat = beatForSection(beats, section);
              const selected = section.id === active?.id;
              const removable =
                Boolean(onDeleteSection) &&
                !PROTECTED_SECTION_TYPES.has(section.type);
              const name = sectionDisplayName(section, beat?.title);
              const index = config.sections.findIndex(
                (item) => item.id === section.id,
              );
              const prev = index > 0 ? config.sections[index - 1] : undefined;
              const nextSec =
                index >= 0 ? config.sections[index + 1] : undefined;
              const canMove =
                Boolean(onMoveSection) &&
                !PROTECTED_SECTION_TYPES.has(section.type);
              const canUp =
                canMove &&
                Boolean(prev) &&
                !PROTECTED_SECTION_TYPES.has(prev!.type);
              const canDown =
                canMove &&
                Boolean(nextSec) &&
                !PROTECTED_SECTION_TYPES.has(nextSec!.type);
              return (
                <div
                  key={section.id}
                  className={`flex shrink-0 items-center overflow-hidden rounded-md border ${
                    selected
                      ? "border-[#0f766e] bg-[#f0fdfa]"
                      : "border-transparent"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSection(section.id)}
                    className={`px-2.5 py-1 text-xs transition ${
                      selected
                        ? "font-medium text-[#0f766e]"
                        : "text-[#64748b] hover:text-[#0f172a]"
                    }`}
                  >
                    {name}
                  </button>
                  {canMove ? (
                    <span className="flex border-l border-[#99f6e4]/60">
                      <button
                        type="button"
                        title={`Move ${name} earlier`}
                        aria-label={`Move ${name} earlier`}
                        disabled={busy || !canUp}
                        onClick={(event) => {
                          event.stopPropagation();
                          onMoveSection?.(section.id, -1);
                        }}
                        className="px-1 py-1 text-[10px] text-[#0f766e] hover:bg-[#f0fdfa] disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        title={`Move ${name} later`}
                        aria-label={`Move ${name} later`}
                        disabled={busy || !canDown}
                        onClick={(event) => {
                          event.stopPropagation();
                          onMoveSection?.(section.id, 1);
                        }}
                        className="px-1 py-1 text-[10px] text-[#0f766e] hover:bg-[#f0fdfa] disabled:opacity-30"
                      >
                        ↓
                      </button>
                    </span>
                  ) : null}
                  {removable ? (
                    <button
                      type="button"
                      title={`Delete ${name}`}
                      aria-label={`Delete ${name}`}
                      disabled={busy}
                      onClick={(event) => {
                        event.stopPropagation();
                        void onDeleteSection?.(section.id);
                      }}
                      className="border-l border-[#99f6e4]/60 px-1.5 py-1 text-xs text-[#b91c1c] hover:bg-[#fef2f2] disabled:opacity-40"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              );
            })}
            {onAddSection ? (
              <button
                type="button"
                onClick={() => {
                  setAddOpen((open) => {
                    if (open) return false;
                    const fallback =
                      active &&
                      active.type !== "footer" &&
                      active.type !== "navbar"
                        ? active.id
                        : (config.sections.find((item) => item.type === "hero")
                            ?.id ?? "");
                    setAddAfterId(fallback);
                    return true;
                  });
                }}
                className={`shrink-0 rounded-md border border-dashed border-[#99f6e4] px-2.5 py-1 text-xs font-medium text-[#0f766e] hover:bg-[#f0fdfa] ${tutorialClass("add-section")}`}
              >
                {addOpen ? "Close" : "+ Section"}
              </button>
            ) : null}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            {onUndo ? (
              <button
                type="button"
                className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1] disabled:opacity-40"
                disabled={busy || !canUndo}
                onClick={onUndo}
              >
                Undo
              </button>
            ) : null}
            {onReset ? (
              <button
                type="button"
                className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1] disabled:opacity-40"
                disabled={busy}
                onClick={() => {
                  onReset();
                }}
                title="Reset to when you opened studio"
              >
                Reset
              </button>
            ) : null}
            <button
              type="button"
              className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1]"
              onClick={() => setTutorialForceOpen(true)}
              title="Replay the new-user walkthrough"
            >
              Tutorial
            </button>
            {coachPlan?.steps.length ? (
              <button
                type="button"
                className={`rounded-md border border-[#0f766e] px-2.5 py-1 text-xs font-medium text-[#0f766e] hover:bg-[#f0fdfa] ${tutorialClass("guide")}`}
                onClick={() => setCoachOpen((value) => !value)}
              >
                {coachOpen ? "Hide guide" : "Guide"}
              </button>
            ) : null}
            <button
              type="button"
              className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1]"
              onClick={() => setTipsOpen((value) => !value)}
            >
              {tipsOpen ? "Hide tips" : "Tips"}
            </button>
            {onUploadFiles ? (
              <button
                type="button"
                data-studio-photos-button=""
                disabled={!photoTarget}
                title={
                  photoTarget
                    ? `Upload photos for ${photoTarget.type}`
                    : "Add a hero, About, Services, Gallery, CTA or Contact section to upload photos"
                }
                onClick={() => {
                  if (!photoTarget) return;
                  onSelectSection(photoTarget.id);
                  setEditorOpen(true);
                }}
                className="rounded-md border border-[#0f766e] px-2.5 py-1 text-xs font-medium text-[#0f766e] hover:bg-[#f0fdfa] disabled:opacity-40"
              >
                Photos
              </button>
            ) : null}
            <button
              type="button"
              className={`rounded-md border border-[#0f766e] bg-[#f0fdfa] px-2.5 py-1 text-xs font-medium text-[#0f766e] ${tutorialClass("edit")}`}
              onClick={() => setEditorOpen(true)}
            >
              Edit
            </button>
            <button
              type="button"
              className={`rounded-md bg-[#0f172a] px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50 ${tutorialClass("next")}`}
              disabled={busy || !canContinue}
              onClick={onContinue}
            >
              {active &&
              studioSections[studioSections.length - 1]?.id === active.id
                ? "Finish"
                : "Next"}
            </button>
          </div>
        </div>

        {notice ? (
          <div className="flex items-center justify-between gap-3 border-t border-[#99f6e4] bg-[#f0fdfa] px-3 py-2 sm:px-4">
            <p className="text-sm text-[#134e4a]">{notice}</p>
            {onDismissNotice ? (
              <button
                type="button"
                className="shrink-0 text-xs text-[#0f766e] underline"
                onClick={onDismissNotice}
              >
                Dismiss
              </button>
            ) : null}
          </div>
        ) : null}

        {coachOpen && coachPlan && coachStep ? (
          <div className="space-y-2 border-t border-[#0f766e]/20 bg-[#f0fdfa] px-3 py-3 sm:px-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]">
                  Gold path · step {coachIndex + 1} of {coachPlan.steps.length}
                </p>
                <p className="owner-heading mt-1 text-base">{coachStep.title}</p>
                <p className="mt-1 text-sm text-[#134e4a]">{coachStep.goal}</p>
                {coachPlan.summary ? (
                  <p className="mt-1 text-xs text-[#64748b]">{coachPlan.summary}</p>
                ) : null}
              </div>
              <p className="shrink-0 rounded-md border border-[#99f6e4] bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0f766e]">
                {coachStep.action === "add" ? "Add section" : "Edit section"}
              </p>
            </div>
            {coachStep.needs.length > 0 ? (
              <div>
                <p className="text-xs font-semibold text-[#134e4a]">
                  You may need
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[#134e4a]">
                  {coachStep.needs.map((need) => (
                    <li key={need}>{need}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {coachStep.referenceHint ? (
              <p className="text-xs text-[#0f766e]">
                From your reference: {coachStep.referenceHint}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="owner-btn-primary !py-1.5 text-sm"
                disabled={busy}
                onClick={() => runCoachStep(coachStep)}
              >
                {coachStep.action === "add"
                  ? `Add ${coachStep.title}`
                  : `Open ${coachStep.title}`}
              </button>
              <button
                type="button"
                className="owner-btn-ghost !py-1.5 text-sm"
                disabled={coachIndex <= 0}
                onClick={() => setCoachIndex((value) => Math.max(0, value - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="owner-btn-ghost !py-1.5 text-sm"
                disabled={coachIndex >= coachPlan.steps.length - 1}
                onClick={() =>
                  setCoachIndex((value) =>
                    Math.min(coachPlan.steps.length - 1, value + 1),
                  )
                }
              >
                Next step
              </button>
            </div>
          </div>
        ) : null}

        {addOpen && onAddSection ? (
          <div className="space-y-3 border-t border-[#e2e8f0] bg-[#f0fdfa] px-3 py-3 sm:px-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]">
                Add a section
              </p>
              <p className="mt-1 text-xs text-[#134e4a]">
                {addFill === "blank"
                  ? "Custom page is like the main front — a big photo with heading and subheading. Name it yourself. Add as many as you want."
                  : "Ready-made starts from a template (Offer, Story, Visit, Gallery…). Name each one — add as many of the same kind as you want. The menu uses those names."}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["ready", "Ready-made layout"],
                  ["blank", "Custom page"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAddFill(id)}
                  className={`rounded-md border px-2.5 py-1 text-xs transition ${
                    addFill === id
                      ? "border-[#0f766e] bg-white font-medium text-[#0f766e]"
                      : "border-[#99f6e4] bg-white/70 text-[#134e4a] hover:border-[#0f766e]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {addFill === "ready" ? (
              <div className="flex flex-wrap gap-1.5">
                {ADDABLE_SECTION_TYPES.map((option) => {
                  const count = config.sections.filter(
                    (section) => section.type === option.type,
                  ).length;
                  const selected = addType === option.type;
                  return (
                    <button
                      key={option.type}
                      type="button"
                      title={option.blurb}
                      onClick={() => setAddType(option.type)}
                      className={`rounded-md border px-2.5 py-1 text-xs transition ${
                        selected
                          ? "border-[#0f766e] bg-white font-medium text-[#0f766e]"
                          : "border-[#99f6e4] bg-white/70 text-[#134e4a] hover:border-[#0f766e]"
                      }`}
                    >
                      {option.label}
                      {count > 0 ? ` · ${count}` : ""}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <label className="block text-xs font-medium text-[#134e4a]">
              Section name
              <input
                className="owner-input mt-1 text-sm"
                value={addSectionName}
                placeholder="e.g. Wines, Our story, Visit us"
                onChange={(event) => setAddSectionName(event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-[#134e4a]">
              Place after
              <select
                className="owner-input mt-1 text-sm"
                value={addAfterId}
                onChange={(event) => setAddAfterId(event.target.value)}
              >
                {config.sections
                  .filter((section) => section.type !== "footer")
                  .map((section) => (
                    <option key={section.id} value={section.id}>
                      {sectionDisplayName(
                        section,
                        beatForSection(beats, section)?.title,
                      )}
                    </option>
                  ))}
              </select>
              <span className="mt-1 block text-[11px] font-normal text-[#0f766e]">
                The new page sits directly under this one. Use ↑ ↓ on the tabs
                anytime to move it later.
              </span>
            </label>
            <button
              type="button"
              className="owner-btn-primary !py-2 text-sm"
              disabled={busy || addingSection || !addSectionName.trim()}
              onClick={() => {
                void (async () => {
                  if (addFill === "blank") {
                    await onAddSection({
                      type: CUSTOM_PAGE_SECTION_TYPE,
                      fill: "blank",
                      sectionName: addSectionName.trim(),
                      afterSectionId: addAfterId || null,
                    });
                  } else {
                    await onAddSection({
                      type: addType,
                      fill: "ready",
                      sectionName: addSectionName.trim(),
                      afterSectionId: addAfterId || null,
                    });
                  }
                  setAddOpen(false);
                  setAddSectionName("");
                  setEditorOpen(true);
                })();
              }}
            >
              {addFill === "blank"
                  ? "Add custom page"
                  : "Add ready-made section"}
            </button>
          </div>
        ) : null}

        {mediaFitSection || heroSection ? (
          <div
            className={`space-y-1.5 border-t border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 sm:px-4 ${
              previewMode === "mobile" ? "max-h-24 overflow-y-auto" : ""
            }`}
          >
            {previewMode === "mobile" ? (
              <p
                data-quick-bar-device="phone"
                className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0f766e]"
              >
                Phone only — tablet, laptop &amp; desktop unchanged
              </p>
            ) : null}
            {mediaFitSection ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">
                  Photo fit
                </span>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ["cover", "Crop to fill"],
                      ["contain", "Show full photo"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={`fit-${id}`}
                      type="button"
                      className={`rounded-md border px-2 py-0.5 text-xs transition ${
                        currentImageFit === id
                          ? "border-[#0f766e] bg-[#f0fdfa] font-medium text-[#0f766e]"
                          : "border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cbd5e1]"
                      }`}
                      onClick={() => patchImageFit(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {!heroSection ? (
                  <button
                    type="button"
                    className="ml-auto text-xs text-[#0f766e] hover:underline"
                    onClick={() => setEditorOpen(true)}
                  >
                    More in Edit
                  </button>
                ) : null}
              </div>
            ) : null}
            {heroSection ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">
                    Photo dim
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ["none", "Off"],
                        ["light", "Light"],
                        ["medium", "Med"],
                        ["heavy", "Heavy"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={`veil-${id}`}
                        type="button"
                        className={`rounded-md border px-2 py-0.5 text-xs transition ${
                          currentMediaVeil === id
                            ? "border-[#0f766e] bg-[#f0fdfa] font-medium text-[#0f766e]"
                            : "border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cbd5e1]"
                        }`}
                        onClick={() => patchHeroMediaVeil(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">
                    Bottom fade
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ["none", "Off"],
                        ["soft", "Soft"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={`fade-${id}`}
                        type="button"
                        className={`rounded-md border px-2 py-0.5 text-xs transition ${
                          (heroProps.bottomFade === "soft" ? "soft" : "none") ===
                          id
                            ? "border-[#0f766e] bg-[#f0fdfa] font-medium text-[#0f766e]"
                            : "border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cbd5e1]"
                        }`}
                        onClick={() => patchHeroBottomFade(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </header>

      {/* Tips float over preview — only when explicitly opened */}
      {tipsOpen ? (
        <div className="absolute left-3 top-14 z-40 max-w-sm rounded-xl border border-[#0f766e]/25 bg-white p-3 shadow-lg sm:left-4">
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f766e]">
              {guide?.title ?? "Tips"}
            </p>
            <button
              type="button"
              className="text-xs text-[#64748b] hover:text-[#0f172a]"
              onClick={() => setTipsOpen(false)}
            >
              Close
            </button>
          </div>
          {guide?.why ? (
            <p className="mb-2 text-sm text-[#475569]">{guide.why}</p>
          ) : null}
          {referenceTips.length > 0 ? (
            <ul className="mb-2 list-disc space-y-1 pl-4 text-sm text-[#134e4a]">
              {referenceTips.map((tip) => (
                <li key={tip.slice(0, 48)}>{tip}</li>
              ))}
            </ul>
          ) : null}
          {guide?.questions?.length ? (
            <ul className="list-disc space-y-1 pl-4 text-sm text-[#475569]">
              {guide.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          ) : null}
          {guide && guide.minPhotos > 0 ? (
            <p className="mt-2 text-xs text-[#64748b]">
              Photos on this page: {mediaCount}/{guide.minPhotos}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Preview + editor side-by-side so layout/type match the visible pane
          (fixed overlay made vw-based type look huge next to the drawer). */}
      <div className="flex min-h-0 flex-1">
        <div
          className={`min-h-0 min-w-0 flex-1 overflow-hidden ${
            previewMode === "mobile" ? "bg-[#0f172a]" : "bg-[#e8edf2]"
          } ${tutorialClass("preview")}`}
        >
          <DeviceSitePreview
            config={config}
            mediaById={mediaById}
            device={previewMode}
            scrollSectionId={active?.id ?? null}
            showDeviceChrome={previewMode === "mobile"}
          />
        </div>

        {editorOpen && active ? (
          <aside className="z-50 flex w-full max-w-md shrink-0 flex-col border-l border-[#e2e8f0] bg-white shadow-2xl max-md:fixed max-md:inset-y-0 max-md:right-0 md:shadow-none">
            <div className="shrink-0 border-b border-[#e2e8f0] px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0f766e]">
                    Editing
                  </p>
                  <p className="owner-heading mt-1 text-lg">
                    {sectionDisplayName(active, guide?.title)}
                  </p>
                  {guide?.why ? (
                    <p className="mt-1 text-sm text-[#64748b]">{guide.why}</p>
                  ) : null}
                </div>
                {onDeleteSection &&
                !PROTECTED_SECTION_TYPES.has(active.type) ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void (async () => {
                        await onDeleteSection(active.id);
                        setEditorOpen(false);
                      })();
                    }}
                    className="shrink-0 rounded-md border border-[#fecaca] px-2.5 py-1 text-xs font-medium text-[#b91c1c] hover:bg-[#fef2f2] disabled:opacity-50"
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </div>
            {guideExtra ? (
              <div className="shrink-0 border-b border-[#e2e8f0] px-4 py-3">
                {guideExtra}
              </div>
            ) : null}
            <div className="min-h-0 flex-1 overflow-hidden">
              <SectionEditor
                key={`${active.id}-${editorSyncEpoch}-${historyEpoch}`}
                section={active}
                mediaById={mediaById}
                previewDevice={previewMode}
                templateId={config.theme.templateId}
                themeColors={{
                  primary: config.theme.primaryColor,
                  secondary: config.theme.secondaryColor ?? "#F4EFE7",
                  accent: config.theme.accentColor,
                }}
                presentSections={config.sections}
                saving={busy}
                aiTips={[
                  ...(guide?.questions ?? []),
                  ...referenceTips.slice(0, 2),
                ]}
                onRewriteWithAi={onRegenerate}
                rewriting={busy}
                onUploadFiles={onUploadFiles}
                uploading={uploading}
                onRecommendPhoneFocus={onRecommendPhoneFocus}
                onCancel={() => setEditorOpen(false)}
                onSave={async (section) => {
                  await onSaveSection(section);
                  setEditorOpen(false);
                }}
                canDelete={
                  Boolean(onDeleteSection) &&
                  !PROTECTED_SECTION_TYPES.has(active.type)
                }
                onDelete={
                  onDeleteSection
                    ? async () => {
                        await onDeleteSection(active.id);
                        setEditorOpen(false);
                      }
                    : undefined
                }
                onDraftChange={onDraftChange}
              />
            </div>
          </aside>
        ) : null}
      </div>

      <StudioTutorial
        key={tutorialForceOpen ? "tutorial-forced" : "tutorial-default"}
        forceOpen={tutorialForceOpen}
        onForceOpenConsumed={() => setTutorialForceOpen(false)}
        onTargetChange={setTutorialTarget}
        hasGuide={Boolean(coachPlan?.steps.length)}
      />
    </div>
  );
}
