export interface EditorTutorialStep {
  id: string;
  title: string;
  body: string;
}

export const EDITOR_TUTORIAL_STEPS: EditorTutorialStep[] = [
  {
    id: "drawer",
    title: "This drawer edits one section",
    body: "Everything here is for the tab you picked — menu, story, visit, and so on. The preview on the left updates as you type. Save at the bottom when it looks right.",
  },
  {
    id: "photos",
    title: "Photos",
    body: "Upload or tap a picture to put it on this section. Desktop, laptop, and tablet share one photo. Switch the studio to Phone first if you want a different picture only on phones.",
  },
  {
    id: "heading",
    title: "Heading and subheading",
    body: "Heading is the big line on the page. Subheading is the smaller text under it. Title (when you see it) is a short line above the heading — like OUR STORY. Section name at the top is only the tab label, not the heading.",
  },
  {
    id: "links",
    title: "Links, italic, underline",
    body: "Select a word in a text field, then paste a URL or use italic / underline. The whole heading can also have a link in the small URL field under it. Buttons have their own “goes to” list.",
  },
  {
    id: "place",
    title: "Align and place",
    body: "Left / Center / Right lines up the text. Left ↔ Right and Up ↔ Down slide that block on the photo. Size sliders change how large the heading and body are. 50 on a slider is the resting spot.",
  },
  {
    id: "devices",
    title: "Phone vs the other views",
    body: "The banner at the top tells you which view you are editing. Phone changes stay on phones. Tablet, laptop, and desktop share the other layout and photo.",
  },
  {
    id: "save",
    title: "Save this section",
    body: "Save section keeps this block. Cancel drops unsaved typing in the drawer. Delete removes the whole section from the page (not the top menu or footer).",
  },
];
