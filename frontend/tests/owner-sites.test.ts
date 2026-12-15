import { describe, expect, it } from "vitest";
import { sitesAfterDelete } from "@/lib/sites/owner-sites";
import type { SiteRow } from "@/lib/supabase/database.types";

function site(id: string, name: string): SiteRow {
  return {
    id,
    owner_id: "owner",
    business_name: name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    status: "draft",
    style: null,
    site_config: {},
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

describe("sitesAfterDelete", () => {
  it("drops the deleted site and selects another remaining one", () => {
    const everest = site("a", "Everest");
    const winery = site("b", "Winery");
    expect(sitesAfterDelete([everest, winery], "a")).toEqual({
      remaining: [winery],
      next: winery,
    });
  });

  it("returns no next site when the last website is removed", () => {
    const everest = site("a", "Everest");
    expect(sitesAfterDelete([everest], "a")).toEqual({
      remaining: [],
      next: null,
    });
  });
});
