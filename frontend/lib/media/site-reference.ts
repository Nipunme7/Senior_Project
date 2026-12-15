import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE_MEDIA_BUCKET } from "@/lib/media/constants";
import { imageUrlToCompressedDataUrl } from "@/lib/preview/image-data-url";

/** Storage object for the inspiration screenshot — not a site photo / media ID. */
export function siteReferenceStoragePath(siteId: string): string {
  const safeSiteId = siteId.trim();
  if (!safeSiteId) {
    throw new Error("siteId is required for a reference screenshot.");
  }
  return `${safeSiteId}/reference/website.jpg`;
}

export async function uploadSiteReferenceImage(
  supabase: SupabaseClient,
  siteId: string,
  file: Blob,
): Promise<string> {
  const path = siteReferenceStoragePath(siteId);
  const { error } = await supabase.storage.from(SITE_MEDIA_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || "image/jpeg",
  });
  if (error) {
    throw new Error(error.message);
  }
  return path;
}

export async function loadSiteReferenceDataUrl(
  supabase: SupabaseClient,
  storagePath: string,
): Promise<string | null> {
  const trimmed = storagePath.trim();
  if (!trimmed) {
    return null;
  }
  const { data, error } = await supabase.storage
    .from(SITE_MEDIA_BUCKET)
    .createSignedUrl(trimmed, 60 * 60);
  if (error || !data?.signedUrl) {
    return null;
  }
  return imageUrlToCompressedDataUrl(data.signedUrl);
}
