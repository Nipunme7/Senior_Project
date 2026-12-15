import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SectionEditor } from "@/components/owner/SectionEditor";
import { SiteRenderer } from "@/renderer/SiteRenderer";
import {
  applyPropsPatch,
  clearPhoneOverrides,
  hasPhoneOverrides,
  mergePhoneProps,
  sectionForDevice,
  sectionWithPhoneProps,
} from "@/lib/sites/mobile-overrides";
import type {
  AboutSectionConfig,
  SiteSection,
  WebsiteConfig,
} from "@/lib/types/website-config";

function aboutSection(extra: Partial<AboutSectionConfig> = {}): AboutSectionConfig {
  return {
    id: "about_01",
    type: "about",
    variant: "text-only",
    props: {
      heading: "Our story",
      body: "Family land.",
      textOffsetX: 50,
      imagePosition: "center",
    },
    ...extra,
  };
}

describe("phone-only overrides (helpers)", () => {
  it("phone edits go to mobileProps only; props are untouched", () => {
    const next = applyPropsPatch(
      aboutSection(),
      { textOffsetX: 10, imagePosition: "top" },
      "mobile",
    ) as AboutSectionConfig;
    expect(next.mobileProps).toEqual({ textOffsetX: 10, imagePosition: "top" });
    expect(next.props.textOffsetX).toBe(50);
    expect(next.props.imagePosition).toBe("center");
  });

  it("phone content edits (wording) stay on mobileProps", () => {
    const next = applyPropsPatch(
      aboutSection(),
      { heading: "New heading", textOffsetX: 80 },
      "mobile",
    ) as AboutSectionConfig;
    expect(next.props.heading).toBe("Our story");
    expect(next.props.textOffsetX).toBe(50);
    expect(next.mobileProps).toEqual({
      heading: "New heading",
      textOffsetX: 80,
    });
  });

  it("phone paragraph/button size stays on mobileProps; desktop blocks keep their size", () => {
    const base = aboutSection({
      props: {
        heading: "Our story",
        body: "Family land.",
        contentBlocks: [
          { kind: "paragraph", text: "Hello.", size: 4 },
          { kind: "button", text: "Visit", href: "#contact_01", size: 5 },
        ],
      },
    });
    const next = applyPropsPatch(
      base,
      {
        contentBlocks: [
          { kind: "paragraph", text: "Hello.", size: 12 },
          { kind: "button", text: "Visit", href: "#contact_01", size: 18 },
        ],
        paragraphs: ["Hello."],
        body: "Hello.",
      },
      "mobile",
    ) as AboutSectionConfig;
    expect(next.props.contentBlocks).toEqual([
      { kind: "paragraph", text: "Hello.", size: 4 },
      { kind: "button", text: "Visit", href: "#contact_01", size: 5 },
    ]);
    expect(next.props.body).toBe("Family land.");
    expect(next.mobileProps?.body).toBe("Hello.");
    expect(next.mobileProps?.paragraphs).toEqual(["Hello."]);
    expect(next.mobileProps?.contentBlocks).toEqual([
      { size: 12 },
      { size: 18 },
    ]);
    const phoneView = sectionForDevice(next, "mobile") as AboutSectionConfig;
    expect(phoneView.props.contentBlocks?.[0]?.size).toBe(12);
    const desktopView = sectionForDevice(next, "desktop") as AboutSectionConfig;
    expect(desktopView.props.contentBlocks?.[0]?.size).toBe(4);
  });

  it("title, paragraphs, and size stay phone-only", () => {
    const next = applyPropsPatch(
      aboutSection(),
      {
        titleText: "Est. 1994",
        paragraphs: ["One.", "Two."],
        titleSize: 8,
        imageSize: 9,
      },
      "mobile",
    ) as AboutSectionConfig;
    expect(next.props.titleText).toBeUndefined();
    expect(next.props.paragraphs).toBeUndefined();
    expect(next.props.titleSize).toBeUndefined();
    expect(next.props.imageSize).toBeUndefined();
    expect(next.mobileProps).toEqual({
      titleText: "Est. 1994",
      paragraphs: ["One.", "Two."],
      titleSize: 8,
      imageSize: 9,
    });
  });

  it.each(["desktop", "laptop", "tablet"] as const)(
    "%s edits go to props only; phone overrides are untouched",
    (device) => {
      const base = aboutSection({ mobileProps: { textOffsetX: 10 } });
      const next = applyPropsPatch(
        base,
        { textOffsetX: 90, imagePosition: "bottom" },
        device,
      ) as AboutSectionConfig;
      expect(next.props.textOffsetX).toBe(90);
      expect(next.props.imagePosition).toBe("bottom");
      expect(next.mobileProps).toEqual({ textOffsetX: 10 });
    },
  );

  it("clearing a phone value falls back to desktop; empty layer is removed", () => {
    const base = aboutSection({ mobileProps: { textOffsetX: 10 } });
    const next = applyPropsPatch(
      base,
      { textOffsetX: undefined },
      "mobile",
    ) as AboutSectionConfig;
    expect(next.mobileProps).toBeUndefined();
    expect(hasPhoneOverrides(next)).toBe(false);
  });

  it("merge applies allowed style and copy keys; unknown keys stay off", () => {
    const merged = mergePhoneProps(
      { heading: "A", textOffsetX: 50 },
      { textOffsetX: 20, heading: "Phone heading", script: "nope" },
    );
    expect(merged).toEqual({ heading: "Phone heading", textOffsetX: 20 });
  });

  it("sectionForDevice shows phone values on phone only", () => {
    const base = aboutSection({ mobileProps: { textOffsetX: 10 } });
    expect(
      (sectionForDevice(base, "mobile") as AboutSectionConfig).props.textOffsetX,
    ).toBe(10);
    for (const device of ["desktop", "laptop", "tablet"] as const) {
      expect(
        (sectionForDevice(base, device) as AboutSectionConfig).props.textOffsetX,
      ).toBe(50);
    }
    expect(sectionWithPhoneProps(base).props).not.toBe(base.props);
  });

  it("reset removes every phone override", () => {
    const base = aboutSection({ mobileProps: { textOffsetX: 10 } });
    const next = clearPhoneOverrides(base);
    expect(next.mobileProps).toBeUndefined();
    expect((next as AboutSectionConfig).props.textOffsetX).toBe(50);
  });
});

function mockViewport(isPhone: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: isPhone && query.includes("max-width"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    })),
  );
}

describe("SiteRenderer applies phone overrides below md only", () => {
  const config: WebsiteConfig = {
    siteName: "Test",
    theme: {
      style: "luxury",
      primaryColor: "#111111",
      secondaryColor: "#f4efe7",
      accentColor: "#6b1f2f",
    },
    sections: [
      aboutSection({
        mobileProps: { headingColor: "#ff0000" },
        props: {
          heading: "Our story",
          body: "Family land.",
          headingColor: "#00ff00",
        },
      }),
    ],
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("phone viewport uses mobileProps", () => {
    mockViewport(true);
    render(<SiteRenderer config={config} mediaById={{}} chrome="live" />);
    const heading = screen.getByText("Our story");
    expect(heading.style.color).toBe("rgb(255, 0, 0)");
  });

  it("tablet / laptop / desktop viewport ignores mobileProps", () => {
    mockViewport(false);
    render(<SiteRenderer config={config} mediaById={{}} chrome="live" />);
    const heading = screen.getByText("Our story");
    expect(heading.style.color).toBe("rgb(0, 255, 0)");
  });
});

describe("SectionEditor routes edits by active device", () => {
  function sliderFor(label: RegExp): HTMLInputElement {
    const matches = screen.getAllByText(label);
    const labelEl = matches.at(-1)?.closest("label");
    const input = labelEl?.querySelector('input[type="range"]');
    expect(input).not.toBeNull();
    return input as HTMLInputElement;
  }

  it("Phone view writes position to mobileProps and leaves props alone", () => {
    const drafts: SiteSection[] = [];
    render(
      <SectionEditor
        section={aboutSection()}
        mediaById={{}}
        previewDevice="mobile"
        onCancel={() => {}}
        onSave={() => {}}
        onDraftChange={(next) => drafts.push(next)}
      />,
    );
    expect(
      document.querySelector('[data-editor-device-banner="phone"]'),
    ).not.toBeNull();

    fireEvent.change(sliderFor(/Left ← → Right/), { target: { value: "15" } });

    const last = drafts.at(-1) as AboutSectionConfig;
    expect(last.mobileProps?.textOffsetX).toBe(15);
    expect(last.props.textOffsetX).toBe(50);
  });

  it("Desktop view writes position to props and keeps the phone layout", () => {
    const drafts: SiteSection[] = [];
    render(
      <SectionEditor
        section={aboutSection({ mobileProps: { textOffsetX: 15 } })}
        mediaById={{}}
        previewDevice="desktop"
        onCancel={() => {}}
        onSave={() => {}}
        onDraftChange={(next) => drafts.push(next)}
      />,
    );
    expect(
      document.querySelector('[data-editor-device-banner="shared"]'),
    ).not.toBeNull();

    fireEvent.change(sliderFor(/Left ← → Right/), { target: { value: "80" } });

    const last = drafts.at(-1) as AboutSectionConfig;
    expect(last.props.textOffsetX).toBe(80);
    expect(last.mobileProps).toEqual({ textOffsetX: 15 });
  });

  it("Phone view shows the phone value in the slider and can reset it", () => {
    const drafts: SiteSection[] = [];
    render(
      <SectionEditor
        section={aboutSection({ mobileProps: { textOffsetX: 15 } })}
        mediaById={{}}
        previewDevice="mobile"
        onCancel={() => {}}
        onSave={() => {}}
        onDraftChange={(next) => drafts.push(next)}
      />,
    );
    expect(sliderFor(/Left ← → Right/).value).toBe("15");
    expect(screen.getByText("Title")).toBeTruthy();
    expect(sliderFor(/^Title size$/)).toBeTruthy();
    expect(sliderFor(/^Paragraph size$/)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Match desktop again/i }),
    );
    const last = drafts.at(-1) as AboutSectionConfig;
    expect(last.mobileProps).toBeUndefined();
    expect(last.props.textOffsetX).toBe(50);
  });
});
