import { describe, expect, it } from "vitest";
import { shouldPushSectionDraftUndo } from "@/lib/owner/studio-history";

describe("studio section undo checkpoints", () => {
  it("snapshots the first edit of a section, including after save", () => {
    expect(shouldPushSectionDraftUndo(null, "hero_01")).toBe(true);
    expect(shouldPushSectionDraftUndo("hero_01", "hero_01")).toBe(false);
  });

  it("snapshots again when the owner switches sections", () => {
    expect(shouldPushSectionDraftUndo("hero_01", "about_01")).toBe(true);
  });
});
