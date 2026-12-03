import { describe, expect, it } from "vitest";
import {
  STORY_MIN_PHOTOS,
  STORY_MIN_PHOTOS_PER_BEAT,
  STORY_NAV_LINKS,
  STORY_PHOTO_ROLES,
  STORY_SECTION_TYPES,
  countPhotosByRole,
  formatStoryMediaDescription,
  storyPhotosReady,
  storyRoleFromDescription,
} from "@/lib/owner/story-prototype";

describe("story prototype contract", () => {
  it("locks the scroll arc and allows multiple photos per beat", () => {
    expect(STORY_MIN_PHOTOS_PER_BEAT).toBe(1);
    expect(STORY_MIN_PHOTOS).toBe(4);
    expect(STORY_PHOTO_ROLES).toHaveLength(4);
    expect(STORY_SECTION_TYPES).toEqual([
      "navbar",
      "hero",
      "services",
      "about",
      "contact",
      "footer",
    ]);
    expect(STORY_NAV_LINKS.map((link) => link.href)).toEqual([
      "#services_01",
      "#about_01",
      "#contact_01",
    ]);
  });

  it("tags and counts photos per story beat", () => {
    const tagged = formatStoryMediaDescription("offer", "wine list", "a.jpg");
    expect(tagged).toContain("[story:offer]");
    expect(storyRoleFromDescription(tagged)).toBe("offer");

    const rows = [
      { type: "image", description: formatStoryMediaDescription("front", undefined, "1.jpg") },
      { type: "image", description: formatStoryMediaDescription("front", undefined, "2.jpg") },
      { type: "image", description: formatStoryMediaDescription("offer", undefined, "3.jpg") },
      { type: "image", description: formatStoryMediaDescription("about", undefined, "4.jpg") },
      { type: "video", description: formatStoryMediaDescription("extra", undefined, "clip.mp4") },
    ];
    const counts = countPhotosByRole(rows);
    expect(counts.front).toBe(2);
    expect(counts.offer).toBe(1);
    expect(counts.about).toBe(1);
    expect(counts.extra).toBe(0);
    expect(storyPhotosReady(rows)).toBe(false);

    rows.push({
      type: "image",
      description: formatStoryMediaDescription("extra", undefined, "5.jpg"),
    });
    expect(storyPhotosReady(rows)).toBe(true);
  });
});
