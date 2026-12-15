import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EditorTutorial } from "@/components/owner/EditorTutorial";
import { SectionEditor } from "@/components/owner/SectionEditor";
import { EDITOR_TUTORIAL_STEPS } from "@/lib/owner/editor-tutorial";
import type { HeroSectionConfig } from "@/lib/types/website-config";

afterEach(() => {
  cleanup();
});

describe("editor tutorial", () => {
  it("covers photos, headings, links, alignment, devices, and save", () => {
    expect(EDITOR_TUTORIAL_STEPS.map((step) => step.id)).toEqual([
      "drawer",
      "photos",
      "heading",
      "links",
      "place",
      "devices",
      "save",
    ]);
    const joined = EDITOR_TUTORIAL_STEPS.map((step) => step.body).join(" ");
    expect(joined).toMatch(/photo/i);
    expect(joined).toMatch(/Heading/);
    expect(joined).toMatch(/Subheading/);
    expect(joined).toMatch(/URL|link/i);
    expect(joined).toMatch(/Left \/ Center \/ Right/);
    expect(joined).toMatch(/Phone/);
  });

  it("opens from How this works in the edit drawer", () => {
    const hero: HeroSectionConfig = {
      id: "hero_01",
      type: "hero",
      variant: "fullscreen-image",
      mediaIds: [],
      props: { headline: "Welcome" },
    };
    render(
      <SectionEditor
        section={hero}
        mediaById={{}}
        onCancel={() => {}}
        onSave={() => {}}
      />,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "How this works" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText("This drawer edits one section"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("heading", { name: "Photos" }),
    ).toBeInTheDocument();
  });

  it("shows live tips for the open section", () => {
    const hero: HeroSectionConfig = {
      id: "hero_01",
      type: "hero",
      variant: "fullscreen-image",
      mediaIds: [],
      props: { headline: "Welcome" },
    };
    render(
      <SectionEditor
        section={hero}
        mediaById={{}}
        displayTitle="Main front page"
        displayWhy="The big first screen — strong photo + short headline."
        aiTips={["Use one wide photo like the reference."]}
        onCancel={() => {}}
        onSave={() => {}}
      />,
    );
    expect(screen.getByText("Main front page")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tips" }));
    expect(screen.getByText("Tips for this page")).toBeInTheDocument();
    expect(
      screen.getByText("Use one wide photo like the reference."),
    ).toBeInTheDocument();
    expect(screen.getByText("Layout")).toBeInTheDocument();
  });

  it("walks through steps then closes", () => {
    const { rerender } = render(
      <EditorTutorial open={false} onClose={() => {}} />,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    let closed = false;
    rerender(
      <EditorTutorial
        open
        onClose={() => {
          closed = true;
        }}
      />,
    );
    for (let i = 0; i < EDITOR_TUTORIAL_STEPS.length - 1; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    }
    expect(screen.getByText("Save this section")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(closed).toBe(true);
  });
});
