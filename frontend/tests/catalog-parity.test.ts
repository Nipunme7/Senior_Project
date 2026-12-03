import { describe, expect, it } from "vitest";
import { SECTION_TYPES } from "@/lib/types/website-config";
import { VARIANTS_BY_TYPE } from "@/lib/sites/section-edit";
import {
  SITE_TEMPLATE_IDS,
  SITE_TEMPLATES,
  CURRENT_TEMPLATE_VERSION,
} from "@/lib/templates/site-templates";
import { componentMap } from "@/renderer/componentMap";

/**
 * Mirrors backend/component_catalog — keep in sync.
 * Backend pytest also asserts the same ID sets.
 */
const BACKEND_VARIANT_COUNTS: Record<string, number> = {
  navbar: 4,
  hero: 10,
  about: 7,
  services: 7,
  pricing: 2,
  gallery: 7,
  testimonials: 2,
  cta: 3,
  contact: 3,
  footer: 4,
};

describe("catalog parity", () => {
  it("maps every section type to a React component", () => {
    for (const type of SECTION_TYPES) {
      expect(componentMap[type]).toBeTypeOf("function");
    }
  });

  it("keeps variant counts aligned with the backend catalog", () => {
    for (const type of SECTION_TYPES) {
      expect(VARIANTS_BY_TYPE[type].length).toBe(BACKEND_VARIANT_COUNTS[type]);
    }
  });

  it("versions every site template recipe", () => {
    expect(SITE_TEMPLATE_IDS).toContain("essential");
    for (const template of SITE_TEMPLATES) {
      expect(template.version).toBe(CURRENT_TEMPLATE_VERSION);
      expect(SITE_TEMPLATE_IDS).toContain(template.id);
    }
  });
});
