import { describe, expect, it, vi, afterEach } from "vitest";
import { recommendThemeColors } from "@/lib/api/backend";

describe("recommendThemeColors client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("posts image data URLs to recommend-colors", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:8000");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        primaryColor: "#142d26",
        secondaryColor: "#f6f1e8",
        accentColor: "#c1a46c",
        label: "Forest brass",
        rationale: "From the shop photos.",
        imageCount: 1,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await recommendThemeColors("tok", {
      businessName: "Everest Coffee",
      businessType: "cafe",
      style: "minimal",
      templateId: "cafe-hospitality",
      imageDataUrls: ["data:image/jpeg;base64,abc"],
    });

    expect(result.label).toBe("Forest brass");
    expect(result.imageCount).toBe(1);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/v1/sites/recommend-colors");
    expect(init.method).toBe("POST");
    const body = JSON.parse(String(init.body));
    expect(body.businessName).toBe("Everest Coffee");
    expect(body.imageDataUrls).toEqual(["data:image/jpeg;base64,abc"]);
  });
});
