export type StudioTutorialTarget =
  | "preview"
  | "sections"
  | "add-section"
  | "edit"
  | "guide"
  | "next";

export interface StudioTutorialStep {
  id: string;
  title: string;
  body: string;
  /** Optional chrome target to pulse while this beat is active. */
  target?: StudioTutorialTarget;
  hint?: string;
}

export const STUDIO_TUTORIAL_STORAGE_KEY = "sitecraft.studioTutorial.v1";

export const STUDIO_TUTORIAL_STEPS: StudioTutorialStep[] = [
  {
    id: "welcome",
    title: "This is your live site",
    body: "Everything below is the real page visitors will see. You’ll shape it one piece at a time — no coding.",
    target: "preview",
    hint: "Press Space or click Continue",
  },
  {
    id: "sections",
    title: "Start with Top menu, then Main",
    body: "Those tabs are the only sections on the page right now. Open Top menu first, then the main front section.",
    target: "sections",
    hint: "Press to continue",
  },
  {
    id: "edit",
    title: "Edit opens the drawer",
    body: "Hit Edit to change the brand name, headline, photos, and buttons for the selected section.",
    target: "edit",
    hint: "Press to continue",
  },
  {
    id: "add",
    title: "Add sections when you’re ready",
    body: "Offer, Story, Gallery, Visit — none of those show up until you add them. + Section drops in an empty block you fill yourself.",
    target: "add-section",
    hint: "Press to continue",
  },
  {
    id: "guide",
    title: "Guide is your gold path",
    body: "Open Guide anytime for suggested next moves from your brief. It never writes the site for you — it only points.",
    target: "guide",
    hint: "Press to continue",
  },
  {
    id: "finish",
    title: "You’re ready",
    body: "Begin with the top menu, then the main page. When those feel right, add the next section.",
    target: "next",
    hint: "Press to start building",
  },
];

export function readTutorialPreference(): "pending" | "done" | "skipped" {
  if (typeof window === "undefined") return "pending";
  try {
    const raw = window.localStorage.getItem(STUDIO_TUTORIAL_STORAGE_KEY);
    if (raw === "done" || raw === "skipped") return raw;
  } catch {
    // ignore private-mode / blocked storage
  }
  return "pending";
}

export function writeTutorialPreference(value: "done" | "skipped") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STUDIO_TUTORIAL_STORAGE_KEY, value);
  } catch {
    // ignore
  }
}
