import { describe, expect, it } from "vitest";
import { friendlyOwnerMessage } from "@/lib/owner/wizard-errors";

describe("friendlyOwnerMessage", () => {
  it("rewrites draft validation into plain language", () => {
    expect(
      friendlyOwnerMessage(
        "Business name and slug are required to create a draft.",
      ),
    ).toBe("Add your business name so we can save this website.");
  });

  it("leaves unknown messages intact", () => {
    expect(friendlyOwnerMessage("That color contrast is too low.")).toBe(
      "That color contrast is too low.",
    );
  });
});
