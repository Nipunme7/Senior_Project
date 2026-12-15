export type StudioTutorialTarget =
  | "preview"
  | "devices"
  | "sections"
  | "add-section"
  | "edit"
  | "photos"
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
    title: "This is the live page",
    body: "The big preview is exactly what visitors see. Change something in Edit and it shows up here. No code.",
    target: "preview",
    hint: "Press Space, Enter, or Continue",
  },
  {
    id: "devices",
    title: "Phone, tablet, laptop, desktop",
    body: "Use those four buttons to switch views. Layout, photos, type size, and wording you change in Phone stay on phones. Tablet, laptop, and desktop keep their own look.",
    target: "devices",
    hint: "Press to continue",
  },
  {
    id: "sections",
    title: "One tab is one section",
    body: "Top menu, Main, Story, Visit — each tab is a block on the page. Click a tab, then Edit. Reorder with the arrows on the tab.",
    target: "sections",
    hint: "Press to continue",
  },
  {
    id: "edit",
    title: "Edit is where you write and place",
    body: "Open Edit to change headings, paragraphs, colors, fonts, and the Left ↔ Right / Up ↔ Down sliders. How this works inside the drawer walks through photos, links, and alignment. Save in the drawer keeps the section.",
    target: "edit",
    hint: "Press to continue",
  },
  {
    id: "photos",
    title: "Photos are per view",
    body: "Photos opens the library for this section. In Phone view, pick a phone-only photo so it does not replace the desktop picture. In Desktop / Laptop / Tablet, you are editing the shared photo.",
    target: "photos",
    hint: "Press to continue",
  },
  {
    id: "add",
    title: "Add a section when you need it",
    body: "+ Section inserts Offer, Story, Gallery, Visit, and more. Ready-made uses a template; blank is a photo with your own heading.",
    target: "add-section",
    hint: "Press to continue",
  },
  {
    id: "guide",
    title: "Guide is optional hints",
    body: "Guide suggests a next move from your brief. It never rewrites the site. Open Tutorial anytime to see this walkthrough again.",
    target: "guide",
    hint: "Press to continue",
  },
  {
    id: "save",
    title: "Save, then publish when you’re happy",
    body: "Save keeps a draft. Publish (when you have it) puts the site live. Reset restores the draft from when you opened studio.",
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
