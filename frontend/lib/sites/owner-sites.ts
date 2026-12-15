import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE_MEDIA_BUCKET } from "@/lib/media/constants";
import { mediaRowsToSignedAssets } from "@/lib/media/resolve-rows";
import type { MediaRow, SiteRow, SiteStatus } from "@/lib/supabase/database.types";
import { parseWebsiteConfig } from "@/lib/supabase/parse-website-config";
import type { MediaAsset, WebsiteConfig } from "@/lib/types/website-config";

export interface CreateOwnerSiteInput {
  businessName: string;
  slug: string;
  style?: string;
  status?: SiteStatus;
}

export interface OwnedSiteView {
  site: SiteRow;
  config: WebsiteConfig;
  mediaById: Record<string, MediaAsset>;
}

/** List sites owned by the signed-in user. */
export async function listOwnedSites(
  supabase: SupabaseClient,
  ownerId: string,
): Promise<SiteRow[]> {
  const { data, error } = await supabase
    .from("sites")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as SiteRow[];
}

/**
 * Create a draft site for the current user.
 * Requires an authenticated session and a matching profiles row.
 */
export async function createOwnerSite(
  supabase: SupabaseClient,
  userId: string,
  input: CreateOwnerSiteInput,
): Promise<SiteRow> {
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const businessName = input.businessName.trim();

  if (!businessName) {
    throw new Error("Business name is required.");
  }
  if (!slug) {
    throw new Error("Slug is required.");
  }

  const { data, error } = await supabase
    .from("sites")
    .insert({
      owner_id: userId,
      business_name: businessName,
      slug,
      status: input.status ?? "draft",
      style: input.style ?? null,
      site_config: {
        siteName: businessName,
        theme: {
          style: input.style ?? "modern",
          primaryColor: "#171615",
          secondaryColor: "#F4EFE7",
          accentColor: "#C4A579",
        },
        sections: [
          {
            id: "hero_01",
            type: "hero",
            variant: "centered",
            props: {
              headline: businessName,
              subheadline: "Draft site — upload media, then generate with AI.",
            },
          },
        ],
      },
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create site.");
  }

  return data as SiteRow;
}

/** Replace the draft/published site_config for an owned site. */
export async function updateOwnerSiteConfig(
  supabase: SupabaseClient,
  siteId: string,
  config: WebsiteConfig,
  style?: string | null,
): Promise<SiteRow> {
  const patch: { site_config: WebsiteConfig; style?: string | null } = {
    site_config: config,
  };
  if (style !== undefined) {
    patch.style = style;
  }

  const { data, error } = await supabase
    .from("sites")
    .update(patch)
    .eq("id", siteId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update site config.");
  }

  return data as SiteRow;
}

/** Publish an owned site so `/site/{slug}` can serve it publicly. */
export async function publishOwnerSite(
  supabase: SupabaseClient,
  siteId: string,
): Promise<SiteRow> {
  const { data, error } = await supabase
    .from("sites")
    .update({ status: "published" })
    .eq("id", siteId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to publish site.");
  }

  return data as SiteRow;
}

export function sitesAfterDelete(
  sites: SiteRow[],
  deletedId: string,
): { remaining: SiteRow[]; next: SiteRow | null } {
  const remaining = sites.filter((row) => row.id !== deletedId);
  return { remaining, next: remaining[0] ?? null };
}

/**
 * Delete an owned site, its media rows (cascade), and Storage objects.
 * Storage is removed first so RLS still sees the site folder as owned.
 */
export async function deleteOwnerSite(
  supabase: SupabaseClient,
  ownerId: string,
  siteId: string,
): Promise<void> {
  const { data: owned, error: lookupError } = await supabase
    .from("sites")
    .select("id")
    .eq("id", siteId)
    .eq("owner_id", ownerId)
    .maybeSingle();

  if (lookupError) {
    throw new Error(lookupError.message);
  }
  if (!owned) {
    throw new Error("That website was not found, or you don’t own it.");
  }

  const { data: media, error: mediaError } = await supabase
    .from("media")
    .select("storage_path")
    .eq("site_id", siteId);

  if (mediaError) {
    throw new Error(mediaError.message);
  }

  const paths = (media ?? [])
    .map((row) => row.storage_path)
    .filter((path): path is string => Boolean(path));

  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from(SITE_MEDIA_BUCKET)
      .remove(paths);
    if (storageError) {
      throw new Error(
        `Could not remove this website’s files: ${storageError.message}`,
      );
    }
  }

  const { error: deleteError } = await supabase
    .from("sites")
    .delete()
    .eq("id", siteId)
    .eq("owner_id", ownerId);

  if (deleteError) {
    throw new Error(deleteError.message);
  }
}

/** Load an owned site (draft or published) by slug for owner preview. */
export async function getOwnedSiteBySlug(
  supabase: SupabaseClient,
  ownerId: string,
  slug: string,
  supabaseUrl: string,
): Promise<OwnedSiteView | null> {
  const { data, error } = await supabase
    .from("sites")
    .select("*")
    .eq("owner_id", ownerId)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    return null;
  }

  const site = data as SiteRow;
  const config = parseWebsiteConfig(site.site_config);
  if (!config) {
    throw new Error("Stored site_config is invalid.");
  }

  const { data: mediaData, error: mediaError } = await supabase
    .from("media")
    .select("id, storage_path, type, description")
    .eq("site_id", site.id);

  if (mediaError) {
    throw new Error(mediaError.message);
  }

  const mediaRows = (mediaData ?? []) as Pick<
    MediaRow,
    "id" | "storage_path" | "type" | "description"
  >[];

  const mediaById = await mediaRowsToSignedAssets(
    supabase,
    mediaRows,
    supabaseUrl,
  );

  return {
    site,
    config,
    mediaById,
  };
}
