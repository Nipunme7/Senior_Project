import { describe, expect, it } from "vitest";
import { buildStudioCoachPlan } from "@/lib/owner/studio-coach";

describe("studio-coach", () => {
  it("starts with navbar then hero and suggests offer from brief without forcing contact", () => {
    const plan = buildStudioCoachPlan({
      businessName: "Rivermere Estate",
      businessType: "winery",
      description: "Family vineyard with cold-climate wines",
      services: ["Tasting flights", "Bottle shop"],
      inspirationTitle: "Luxury hospitality",
      inspirationHint: "Dark, spare, premium",
      presentTypes: ["navbar", "hero", "footer"],
    });

    expect(plan.steps[0]?.sectionType).toBe("navbar");
    expect(plan.steps[1]?.sectionType).toBe("hero");
    expect(plan.steps.map((step) => step.sectionType)).toContain("services");
    expect(plan.steps.map((step) => step.sectionType)).not.toContain("contact");
    expect(plan.steps[0]?.needs.length).toBeGreaterThan(0);
    expect(plan.summary.toLowerCase()).toContain("navbar");
  });

  it("suggests contact when the brief mentions visit details", () => {
    const plan = buildStudioCoachPlan({
      businessName: "Rivermere Estate",
      businessType: "winery",
      description: "Tasting room hours and vineyard location",
      presentTypes: ["navbar", "hero", "footer"],
    });
    expect(plan.steps.map((step) => step.sectionType)).toContain("contact");
  });
});
