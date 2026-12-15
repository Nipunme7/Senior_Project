/** Turn wizard/API failures into short owner-facing copy. */
export function friendlyOwnerMessage(message: string): string {
  const trimmed = message.trim();
  const exact: Record<string, string> = {
    "Business name and slug are required to create a draft.":
      "Add your business name so we can save this website.",
    "You must be signed in.": "Please sign in to continue.",
    "Your session expired. Sign in again.":
      "Your session expired. Sign in again to keep going.",
    "Choose a screenshot first.": "Choose an image, then tap Match screenshot.",
    "Reference recommend failed.":
      "We couldn’t match that screenshot. Try another image, or skip this step.",
    "Could not save draft.": "We couldn’t save your draft. Try again.",
    "Could not build skeleton.":
      "We couldn’t open the studio. Fill in the brief and try again.",
    "Failed to load sites.": "We couldn’t load your websites. Refresh the page.",
    "Generation failed.": "We couldn’t generate the site. Try again in a moment.",
    "Could not enhance photo.": "We couldn’t enhance that photo. Try again.",
    "Upload failed.": "That upload didn’t go through. Try a smaller image.",
    "Publish failed.": "We couldn’t publish yet. Try again in a moment.",
    "Could not delete website.": "We couldn’t delete that website. Try again.",
    "No site to publish.": "Save a website first, then publish.",
    "Pick a saved website to delete.": "Choose a website from Active site first.",
    "Supabase is not configured.":
      "This builder isn’t connected right now. Refresh or try again later.",
    "Supabase env vars are missing. Add them to frontend/.env.":
      "This builder isn’t connected right now. Refresh or try again later.",
  };
  if (exact[trimmed]) {
    return exact[trimmed];
  }
  if (/business name/i.test(trimmed) && /slug/i.test(trimmed)) {
    return "Add your business name so we can save this website.";
  }
  if (/gemini|api key|quota|503/i.test(trimmed)) {
    return "The AI service is busy. Wait a moment and try again.";
  }
  return trimmed;
}
