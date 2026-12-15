import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StudioTutorial } from "@/components/owner/StudioTutorial";
import {
  STUDIO_TUTORIAL_STEPS,
  STUDIO_TUTORIAL_STORAGE_KEY,
  readTutorialPreference,
  writeTutorialPreference,
} from "@/lib/owner/studio-tutorial";

describe("studio-tutorial", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(STUDIO_TUTORIAL_STORAGE_KEY);
  });

  it("covers preview, devices, editing, photos, sections, and save", () => {
    const ids = STUDIO_TUTORIAL_STEPS.map((step) => step.id);
    expect(ids).toEqual([
      "welcome",
      "devices",
      "sections",
      "edit",
      "photos",
      "add",
      "guide",
      "save",
    ]);
    const targets = STUDIO_TUTORIAL_STEPS.map((step) => step.target);
    expect(targets).toEqual([
      "preview",
      "devices",
      "sections",
      "edit",
      "photos",
      "add-section",
      "guide",
      "next",
    ]);
  });

  it("persists done / skipped preferences", () => {
    expect(readTutorialPreference()).toBe("pending");
    writeTutorialPreference("done");
    expect(readTutorialPreference()).toBe("done");
    writeTutorialPreference("skipped");
    expect(readTutorialPreference()).toBe("skipped");
  });

  it("opens the walkthrough whenever open becomes true, even after skip", () => {
    writeTutorialPreference("skipped");
    const { rerender } = render(<StudioTutorial open={false} hasGuide />);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<StudioTutorial open hasGuide />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("This is the live page")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByText("Phone, tablet, laptop, desktop"),
    ).toBeInTheDocument();
  });
});
