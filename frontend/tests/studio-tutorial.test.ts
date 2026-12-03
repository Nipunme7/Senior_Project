import { describe, expect, it } from "vitest";
import {
  STUDIO_TUTORIAL_STEPS,
  STUDIO_TUTORIAL_STORAGE_KEY,
  readTutorialPreference,
  writeTutorialPreference,
} from "@/lib/owner/studio-tutorial";

describe("studio-tutorial", () => {
  it("starts with welcome then top-menu / main guidance", () => {
    expect(STUDIO_TUTORIAL_STEPS[0]?.id).toBe("welcome");
    expect(STUDIO_TUTORIAL_STEPS.map((step) => step.target)).toContain(
      "sections",
    );
    expect(STUDIO_TUTORIAL_STEPS.map((step) => step.target)).toContain("edit");
    expect(STUDIO_TUTORIAL_STEPS.map((step) => step.target)).toContain(
      "add-section",
    );
  });

  it("persists done / skipped preferences", () => {
    window.localStorage.removeItem(STUDIO_TUTORIAL_STORAGE_KEY);
    expect(readTutorialPreference()).toBe("pending");
    writeTutorialPreference("done");
    expect(readTutorialPreference()).toBe("done");
    writeTutorialPreference("skipped");
    expect(readTutorialPreference()).toBe("skipped");
  });
});
