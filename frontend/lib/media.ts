import type { MediaAsset } from "@/lib/types/website-config";

/** Resolve catalog media IDs into renderer-ready assets. Unknown IDs are dropped. */
export function resolveMedia(
  mediaIds: string[] | undefined,
  mediaById: Record<string, MediaAsset>,
): MediaAsset[] {
  if (!mediaIds) {
    return [];
  }

  return mediaIds.flatMap((id) => {
    const asset = mediaById[id];
    return asset ? [asset] : [];
  });
}

export function firstImage(media: MediaAsset[]): MediaAsset | undefined {
  return media.find((asset) => asset.type === "image");
}

export function firstVideo(media: MediaAsset[]): MediaAsset | undefined {
  return media.find((asset) => asset.type === "video");
}

/** First clip, else first photo. */
export function primaryVisual(media: MediaAsset[]): MediaAsset | undefined {
  return firstVideo(media) ?? firstImage(media);
}

/**
 * Phone band media is its own slot. A desktop clip never autoplays on phone
 * unless the owner assigned that clip (or another) to phone.
 * Empty phone slot falls back to the desktop still, not the desktop video.
 */
export function phoneBandVisual(
  desktop: MediaAsset[],
  phone: MediaAsset[],
): MediaAsset | undefined {
  const dedicated = primaryVisual(phone);
  if (dedicated) return dedicated;
  if (firstVideo(desktop)) return firstImage(desktop);
  return firstImage(desktop);
}
