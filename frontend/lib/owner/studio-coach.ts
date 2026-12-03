import type { SectionType } from "@/lib/types/website-config";
import { ADDABLE_SECTION_TYPES, GUIDED_STUDIO_BEATS } from "@/lib/owner/guided-beats";

export type StudioCoachAction = "edit" | "add";

export interface StudioCoachStep {
  id: string;
  sectionType: SectionType;
  title: string;
  action: StudioCoachAction;
  goal: string;
  needs: string[];
  referenceHint?: string;
}

export interface StudioCoachPlan {
  summary: string;
  steps: StudioCoachStep[];
}

function beatFor(type: SectionType) {
  return GUIDED_STUDIO_BEATS.find((beat) => beat.type === type);
}

function presentSet(types: SectionType[]): Set<SectionType> {
  return new Set(types);
}

/**
 * Deterministic gold-path coach from brief + reference cues.
 * Never invents site content — only tells the owner what to edit/add and gather.
 */
export function buildStudioCoachPlan(input: {
  businessName?: string;
  businessType?: string;
  description?: string;
  services?: string[];
  inspirationTitle?: string;
  inspirationHint?: string;
  referenceRationale?: string | null;
  presentTypes: SectionType[];
}): StudioCoachPlan {
  const present = presentSet(input.presentTypes);
  const biz = (input.businessType || "").toLowerCase();
  const desc = `${input.description || ""} ${input.inspirationHint || ""} ${input.referenceRationale || ""}`.toLowerCase();
  const brand = input.businessName?.trim() || "your business";
  const referenceName = input.inspirationTitle?.trim() || "your reference";

  const wantsOffer =
    (input.services?.length ?? 0) > 0 ||
    /wine|menu|service|offer|product|tour|package/.test(desc) ||
    /cafe|salon|winery|restaurant|barber|fitness/.test(biz);
  const wantsStory =
    /story|family|history|about|founded|heritage|team/.test(desc) ||
    /winery|luxury|heritage/.test(`${biz} ${desc}`);
  const wantsGallery =
    /photo|gallery|lookbook|visual|vineyard|interior/.test(desc) ||
    /winery|cafe|salon|studio/.test(biz);
  // Suggest Visit/contact only when the brief talks about place details —
  // never as a forced starter section.
  const wantsVisit = /visit|hours|address|location|tasting room|phone|call us/.test(
    desc,
  );

  const middle: SectionType[] = [];
  if (wantsOffer) middle.push("services");
  if (wantsStory) middle.push("about");
  if (wantsGallery) middle.push("gallery");
  if (wantsVisit) middle.push("contact");

  const ordered: SectionType[] = ["navbar", "hero", ...middle];
  const unique = ordered.filter(
    (type, index) => ordered.indexOf(type) === index,
  );

  const steps: StudioCoachStep[] = unique.map((type) => {
    const beat = beatFor(type);
    const exists = present.has(type);
    const meta = ADDABLE_SECTION_TYPES.find((item) => item.type === type);
    const action: StudioCoachAction =
      type === "navbar" || type === "hero" || exists ? "edit" : "add";

    if (type === "navbar") {
      return {
        id: "coach-navbar",
        sectionType: "navbar",
        title: "Top menu first",
        action: "edit",
        goal: `Match ${referenceName}: set the brand name to “${brand}” and keep 2–4 clear menu buttons (Home / Offer / Story / Visit style).`,
        needs: [
          "Final brand name spelling",
          "Menu labels you want across the top",
          "Which button should be the solid Visit CTA",
        ],
        referenceHint: input.referenceRationale || input.inspirationHint,
      };
    }

    if (type === "hero") {
      return {
        id: "coach-hero",
        sectionType: "hero",
        title: "Main front page",
        action: "edit",
        goal: `Build the first screen like ${referenceName}: one strong photo, a short headline, and one clear next-step button.`,
        needs: [
          "1 hero photo (wide for desktop; optional portrait for phone)",
          "Headline (business name is fine)",
          "Optional short supporting line",
          "Primary button text (e.g. Visit / See wines)",
        ],
        referenceHint: input.referenceRationale || input.inspirationHint,
      };
    }

    const needs =
      type === "services"
        ? [
            "List of offerings (from your brief services if you filled them)",
            "1–2 photos of product / work",
            "Short heading",
          ]
        : type === "about"
          ? [
              "1 true story paragraph",
              "Optional pull-quote",
              "1 photo of place / people / bottles",
            ]
          : type === "gallery"
            ? ["3–6 strong photos", "Short gallery heading"]
            : type === "contact"
              ? [
                  "Address, phone, hours from your brief",
                  "Optional map or closing photo",
                ]
              : beat?.questions ?? ["Your copy", "Any photos for this page"];

    return {
      id: `coach-${type}`,
      sectionType: type,
      title: beat?.title ?? meta?.label ?? type,
      action,
      goal:
        action === "add"
          ? `Add a ${beat?.title ?? type} section next — ${beat?.why ?? "to match the reference flow."}`
          : `Polish your ${beat?.title ?? type}: ${beat?.why ?? "keep it clear and on-brand."}`,
      needs,
      referenceHint: input.referenceRationale || undefined,
    };
  });

  return {
    summary: `We’ll walk ${brand} toward ${referenceName}: navbar → main page → the sections that fit your brief. You add the real copy and photos; this coach only points the way.`,
    steps,
  };
}

export function coachStepIndexForSection(
  plan: StudioCoachPlan,
  sectionType: SectionType | undefined,
): number {
  if (!sectionType) return 0;
  const index = plan.steps.findIndex((step) => step.sectionType === sectionType);
  return index >= 0 ? index : 0;
}
