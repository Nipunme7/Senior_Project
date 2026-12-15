import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SectionEditor } from "@/components/owner/SectionEditor";
import {
  MEDIA_SECTION_TYPES,
  variantsForSection,
} from "@/lib/sites/section-edit";
import type { SectionType, SiteSection } from "@/lib/types/website-config";

function stubSection(type: SectionType): SiteSection {
  const variant = variantsForSection(type, null)[0] ?? "default";
  return {
    id: `${type}_01`,
    type,
    variant,
    // Real configs always carry `items` for list-based sections.
    props: { items: [] },
  } as unknown as SiteSection;
}

function renderEditor(type: SectionType, withUpload: boolean) {
  return render(
    <SectionEditor
      section={stubSection(type)}
      mediaById={{}}
      onCancel={() => {}}
      onSave={() => {}}
      onUploadFiles={withUpload ? vi.fn(async () => []) : undefined}
    />,
  );
}

describe("photo upload is available in every photo section", () => {
  for (const type of MEDIA_SECTION_TYPES) {
    it(`${type}: shows desktop and phone upload buttons after the copy controls`, () => {
      const { container } = renderEditor(type, true);
      const photos = container.querySelector("[data-editor-photos]");
      expect(photos, `${type} has no Photos block`).not.toBeNull();
      expect(
        photos?.querySelector('[data-upload-button="desktop"] input[type="file"]'),
      ).not.toBeNull();
      expect(
        photos?.querySelector('[data-upload-button="phone"] input[type="file"]'),
      ).not.toBeNull();

      // Photos sit under heading/layout controls, just above Save.
      const sliders = container.querySelector('input[type="range"]');
      if (sliders) {
        expect(
          photos!.compareDocumentPosition(sliders) &
            Node.DOCUMENT_POSITION_PRECEDING,
        ).toBeTruthy();
      }
    });
  }

  it("sections that render no photos do not show an upload block", () => {
    for (const type of ["pricing", "testimonials", "footer"] as const) {
      const { container, unmount } = renderEditor(type, true);
      expect(container.querySelector("[data-editor-photos]")).toBeNull();
      unmount();
    }
  });
});
