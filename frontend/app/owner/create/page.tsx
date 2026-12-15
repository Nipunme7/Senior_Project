"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  BackendApiError,
  createDraftSkeleton,
  enhanceOwnerImage,
  fetchSectionTips,
  fetchStudioCoachPlan,
  generateSiteConfig,
  recommendFromReference,
  recommendPhoneFocus,
  recommendThemeColors,
  regenerateSiteSection,
  runVisualSiteQa,
  validateSiteConfig,
} from "@/lib/api/backend";
import {
  buildStudioCoachPlan,
  type StudioCoachPlan,
} from "@/lib/owner/studio-coach";
import {
  ADDABLE_SECTION_TYPES,
  CUSTOM_PAGE_SECTION_TYPE,
  DEFAULT_NAV_LINKS,
  applyNavLinksToExistingConfig,
  defaultGuidedSectionTypes,
  editableNavLinksFromHrefLinks,
  hrefFromNavLink,
  navLinksFromHints,
  pruneConfigToNavAndStarter,
  sectionsFromNavLinks,
  stubSectionForType,
  studioBeatsForSections,
  withWorkingScrollNav,
  type EditableNavLink,
} from "@/lib/owner/guided-beats";
import { withShowFullPhotos } from "@/lib/media/image-fit";
import { shouldPushSectionDraftUndo } from "@/lib/owner/studio-history";
import {
  STORY_GENERATION_HINT,
  STORY_MIN_PHOTOS_PER_BEAT,
  STORY_PHOTO_ROLES,
  formatStoryMediaDescription,
  storyPhotosReady,
  storyRoleFromDescription,
  type StoryPhotoRole,
} from "@/lib/owner/story-prototype";
import { captureSiteSnapshot } from "@/lib/preview/capture-site-snapshot";
import {
  compressImageUrlsForAi,
  fileToCompressedDataUrl,
} from "@/lib/preview/image-data-url";
import {
  mediaRowsToAssets,
  publicMediaUrl,
} from "@/lib/media/resolve-rows";
import { SITE_MEDIA_BUCKET } from "@/lib/media/constants";
import {
  deleteSiteMedia,
  listSiteMedia,
  uploadSiteMedia,
} from "@/lib/media/upload";
import {
  loadSiteReferenceDataUrl,
  uploadSiteReferenceImage,
} from "@/lib/media/site-reference";
import {
  BrandColorPicker,
  type ColorMode,
} from "@/components/owner/BrandColorPicker";
import { DeviceSitePreview } from "@/components/owner/DeviceSitePreview";
import {
  PREVIEW_VIEWPORTS,
  type PreviewDeviceId,
} from "@/lib/preview/preview-viewport";
import { OwnerTopBar } from "@/components/owner/OwnerTopBar";
import { SectionEditor } from "@/components/owner/SectionEditor";
import { SectionStudio } from "@/components/owner/SectionStudio";
import { sectionDisplayName } from "@/lib/sites/section-edit";
import { friendlyOwnerMessage } from "@/lib/owner/wizard-errors";
import {
  INSPIRATION_OPTIONS,
  defaultPaletteForStyle,
  normalizeBrandColors,
  normalizeHexColor,
  themeColorsFromBrand,
  withThemeColors,
  type BrandColorCount,
  type StyleColorPalette,
} from "@/lib/owner/wizard-options";
import {
  SITE_TEMPLATES,
  defaultTemplateForStyle,
  resolveSiteTemplateId,
  type SiteTemplateId,
} from "@/lib/templates/site-templates";
import {
  createOwnerSite,
  deleteOwnerSite,
  listOwnedSites,
  publishOwnerSite,
  sitesAfterDelete,
  updateOwnerSiteConfig,
} from "@/lib/sites/owner-sites";
import {
  PROTECTED_SECTION_TYPES,
  insertSectionAfter,
  moveSection,
  nextSectionId,
  removeSectionFromConfig,
  replaceSectionInConfig,
  rewriteSectionInConfig,
  sectionLabel,
  variantsForSection,
} from "@/lib/sites/section-edit";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import type { MediaRow, SiteRow } from "@/lib/supabase/database.types";
import { parseWebsiteConfig } from "@/lib/supabase/parse-website-config";
import {
  ownerBriefFromFields,
  readOwnerBrief,
  withOwnerBrief,
} from "@/lib/owner/owner-brief";
import type {
  SectionType,
  SiteSection,
  WebsiteConfig,
} from "@/lib/types/website-config";

type Step = 1 | 2 | 3 | 4 | 5;

/** Navbar is edited inside Studio — no separate wizard step. */
const STEPS: { id: Step; label: string }[] = [
  { id: 1, label: "Reference" },
  { id: 2, label: "Brief" },
  { id: 4, label: "Studio" },
  { id: 5, label: "Review" },
];

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function OwnerCreatePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [businessType, setBusinessType] = useState("");
  const [description, setDescription] = useState("");
  const [servicesText, setServicesText] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hours, setHours] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [twitter, setTwitter] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [tiktok, setTiktok] = useState("");
  const [youtube, setYoutube] = useState("");

  const [inspirationId, setInspirationId] = useState(INSPIRATION_OPTIONS[0].id);
  const [templateId, setTemplateId] = useState<SiteTemplateId>(
    () => defaultTemplateForStyle(INSPIRATION_OPTIONS[0].style).id,
  );
  const [colorMode, setColorMode] = useState<ColorMode>("palette");
  const [paletteId, setPaletteId] = useState(
    () => defaultPaletteForStyle(INSPIRATION_OPTIONS[0].style).id,
  );
  const [brandColorCount, setBrandColorCount] = useState<BrandColorCount>(3);
  const [brandColors, setBrandColors] = useState<string[]>(() => [
    ...defaultPaletteForStyle(INSPIRATION_OPTIONS[0].style).colors,
  ]);
  const [aiColorLabel, setAiColorLabel] = useState<string | null>(null);
  const [aiColorRationale, setAiColorRationale] = useState<string | null>(null);
  const [aiColorsBusy, setAiColorsBusy] = useState(false);
  const [enhancingId, setEnhancingId] = useState<string | null>(null);
  const [activePhotoRole, setActivePhotoRole] =
    useState<StoryPhotoRole>("front");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referenceImageDataUrl, setReferenceImageDataUrl] = useState<
    string | null
  >(null);
  const [referenceBusy, setReferenceBusy] = useState(false);
  const [referenceRationale, setReferenceRationale] = useState<string | null>(
    null,
  );
  const [referenceStoragePath, setReferenceStoragePath] = useState<
    string | null
  >(null);
  const [navLinks, setNavLinks] =
    useState<EditableNavLink[]>(DEFAULT_NAV_LINKS);
  const [navVariant] = useState("transparent-overlay");
  const [studioBusy, setStudioBusy] = useState(false);

  const [sites, setSites] = useState<SiteRow[]>([]);
  const [site, setSite] = useState<SiteRow | null>(null);
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [mediaDescription, setMediaDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [visualQaRunning, setVisualQaRunning] = useState(false);
  const [pendingVisualQa, setPendingVisualQa] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deletingSite, setDeletingSite] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [editConfig, setEditConfig] = useState<WebsiteConfig | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [savingSection, setSavingSection] = useState(false);
  const [reviewPreviewMode, setReviewPreviewMode] =
    useState<PreviewDeviceId>("desktop");
  const [studioCanUndo, setStudioCanUndo] = useState(false);
  const [studioCanReset, setStudioCanReset] = useState(false);
  const [studioHistoryEpoch, setStudioHistoryEpoch] = useState(0);
  const [studioNotice, setStudioNotice] = useState<string | null>(null);
  const [studioCoachPlan, setStudioCoachPlan] =
    useState<StudioCoachPlan | null>(null);
  const previewRootRef = useRef<HTMLDivElement>(null);
  const studioUndoStackRef = useRef<WebsiteConfig[]>([]);
  const studioBaselineRef = useRef<WebsiteConfig | null>(null);
  const studioDraftCheckpointSectionRef = useRef<string | null>(null);
  const editConfigRef = useRef<WebsiteConfig | null>(null);
  const studioStarterCleanedRef = useRef(false);
  const mediaFitMigratedRef = useRef(false);
  useEffect(() => {
    editConfigRef.current = editConfig;
  });

  /** Drop legacy Home+Visit defaults so Contact is not kept alive by the menu. */
  function starterNavLinks(links: EditableNavLink[]): EditableNavLink[] {
    const withoutContact = links.filter(
      (link) => !(link.mode === "page" && link.target === "contact"),
    );
    return withoutContact.length > 0 ? withoutContact : [...DEFAULT_NAV_LINKS];
  }

  function cloneConfig(config: WebsiteConfig): WebsiteConfig {
    return structuredClone(config);
  }

  function markStudioBaseline(config: WebsiteConfig) {
    studioBaselineRef.current = cloneConfig(config);
    studioUndoStackRef.current = [];
    studioDraftCheckpointSectionRef.current = null;
    setStudioCanUndo(false);
    setStudioCanReset(true);
  }

  function pushStudioUndo(config: WebsiteConfig) {
    studioUndoStackRef.current.push(cloneConfig(config));
    if (studioUndoStackRef.current.length > 40) {
      studioUndoStackRef.current.shift();
    }
    setStudioCanUndo(true);
  }

  function restoreStudioConfig(next: WebsiteConfig) {
    const navbar = next.sections.find((section) => section.type === "navbar");
    const links = (
      navbar?.props as { links?: { label?: string; href?: string }[] } | undefined
    )?.links;
    if (Array.isArray(links)) {
      setNavLinks(editableNavLinksFromHrefLinks(links));
    }
    const cloned = cloneConfig(next);
    editConfigRef.current = cloned;
    setEditConfig(cloned);
    studioDraftCheckpointSectionRef.current = null;
    setStudioHistoryEpoch((value) => value + 1);
  }

  function onStudioUndo() {
    const previous = studioUndoStackRef.current.pop();
    if (!previous) {
      setStudioCanUndo(false);
      setStudioNotice("Nothing left to undo.");
      return;
    }
    setStudioCanUndo(studioUndoStackRef.current.length > 0);
    restoreStudioConfig(previous);
    setStudioNotice(null);
    const supabase = createBrowserSupabaseClient();
    if (supabase && site) {
      void updateOwnerSiteConfig(
        supabase,
        site.id,
        persistConfig(previous),
        inspiration.style,
      ).then(
        (updated) => {
          setSite(updated);
        },
        (err: unknown) => {
          setError(
            err instanceof Error
              ? err.message
              : "Undid in studio, but the saved draft could not be updated.",
          );
        },
      );
    }
  }

  function onStudioReset() {
    const baseline = studioBaselineRef.current;
    const current = editConfigRef.current;
    if (!current || !baseline) {
      // Recover: treat current studio config as baseline if we lost the ref.
      if (current) {
        markStudioBaseline(current);
        setStudioNotice("Reset ready — change something, then try Reset again.");
        return;
      }
      setStudioNotice("Reset isn’t ready — go Back to Brief, then reopen studio.");
      return;
    }
    const same =
      JSON.stringify(current) === JSON.stringify(baseline);
    if (same) {
      setStudioHistoryEpoch((value) => value + 1);
      setStudioNotice("Already at the starting version.");
      return;
    }
    const confirmed = window.confirm(
      "Reset the studio to when you opened it? You can Undo once after reset.",
    );
    if (!confirmed) {
      setStudioNotice(null);
      return;
    }
    pushStudioUndo(current);
    restoreStudioConfig(baseline);
    setStudioNotice(null);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

  const inspiration = useMemo(
    () =>
      INSPIRATION_OPTIONS.find((item) => item.id === inspirationId) ??
      INSPIRATION_OPTIONS[0],
    [inspirationId],
  );
  const activeTemplate = useMemo(
    () =>
      SITE_TEMPLATES.find((template) => template.id === templateId) ??
      defaultTemplateForStyle(inspiration.style),
    [templateId, inspiration.style],
  );

  const storyMediaReady = useMemo(() => storyPhotosReady(media), [media]);

  const activeColors = useMemo(() => {
    if (colorMode === "custom") {
      return normalizeBrandColors(brandColorCount, brandColors);
    }
    // palette + ai both use a full three-color brand set
    return [
      ...(brandColors.length === 3
        ? (brandColors as [string, string, string])
        : defaultPaletteForStyle(inspiration.style).colors),
    ];
  }, [brandColorCount, brandColors, colorMode, inspiration.style]);

  const themeFromBrand = useMemo(
    () => themeColorsFromBrand(activeColors),
    [activeColors],
  );

  function applyPalette(palette: StyleColorPalette) {
    setColorMode("palette");
    setPaletteId(palette.id);
    setBrandColorCount(3);
    setBrandColors([...palette.colors]);
  }

  function onInspirationChange(nextId: string) {
    setInspirationId(nextId);
    const nextInspiration =
      INSPIRATION_OPTIONS.find((item) => item.id === nextId) ??
      INSPIRATION_OPTIONS[0];
    const nextTemplate = defaultTemplateForStyle(nextInspiration.style);
    setTemplateId(nextTemplate.id);
    if (colorMode === "palette") {
      applyPalette(defaultPaletteForStyle(nextInspiration.style));
    }
  }

  const refreshMedia = useCallback(async (siteId: string) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      return;
    }
    const rows = await listSiteMedia(supabase, siteId);
    setMedia(rows);
  }, []);

  const wizardFactsRef = useRef({
    businessType,
    description,
    servicesText,
    address,
    phone,
    email,
    hours,
    instagram,
    facebook,
    twitter,
    linkedin,
    tiktok,
    youtube,
    templateId,
    inspirationId,
    referenceStoragePath: referenceStoragePath ?? undefined,
    referenceRationale: referenceRationale ?? undefined,
  });
  wizardFactsRef.current = {
    businessType,
    description,
    servicesText,
    address,
    phone,
    email,
    hours,
    instagram,
    facebook,
    twitter,
    linkedin,
    tiktok,
    youtube,
    templateId,
    inspirationId,
    referenceStoragePath: referenceStoragePath ?? undefined,
    referenceRationale: referenceRationale ?? undefined,
  };

  const persistConfig = useCallback((config: WebsiteConfig) => {
    return withOwnerBrief(config, ownerBriefFromFields(wizardFactsRef.current));
  }, []);

  const saveReferenceScreenshot = useCallback(
    async (siteId: string, file: Blob, rationale: string | null) => {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        return;
      }
      const path = await uploadSiteReferenceImage(supabase, siteId, file);
      setReferenceStoragePath(path);
      wizardFactsRef.current = {
        ...wizardFactsRef.current,
        referenceStoragePath: path,
        referenceRationale: rationale?.trim() || undefined,
      };
      if (editConfigRef.current) {
        const updated = await updateOwnerSiteConfig(
          supabase,
          siteId,
          persistConfig(editConfigRef.current),
          inspiration.style,
        );
        setSite(updated);
      }
    },
    [inspiration.style, persistConfig],
  );

  const loadSiteIntoWizard = useCallback(
    async (row: SiteRow) => {
      setSite(row);
      setBusinessName(row.business_name);
      setSlug(row.slug);
      setSlugTouched(true);
      setMediaDescription("");
      setError(null);
      studioStarterCleanedRef.current = false;
      await refreshMedia(row.id);
      const existing = parseWebsiteConfig(row.site_config);
      const savedNav = existing?.sections.find(
        (section) => section.type === "navbar",
      );
      const savedLinks = (
        savedNav?.props as
          | { links?: { label?: string; href?: string }[] }
          | undefined
      )?.links;
      setNavLinks(
        Array.isArray(savedLinks) && savedLinks.length > 0
          ? editableNavLinksFromHrefLinks(savedLinks)
          : [...DEFAULT_NAV_LINKS],
      );
      const brief = readOwnerBrief(existing);
      setBusinessType(brief.businessType ?? "");
      setDescription(brief.description ?? "");
      setServicesText(brief.servicesText ?? "");
      setAddress(brief.address ?? "");
      setPhone(brief.phone ?? "");
      setEmail(brief.email ?? "");
      setHours(brief.hours ?? "");
      setInstagram(brief.instagram ?? "");
      setFacebook(brief.facebook ?? "");
      setTwitter(brief.twitter ?? "");
      setLinkedin(brief.linkedin ?? "");
      setTiktok(brief.tiktok ?? "");
      setYoutube(brief.youtube ?? "");
      setReferenceRationale(brief.referenceRationale ?? null);
      setReferenceStoragePath(brief.referenceStoragePath ?? null);
      setReferenceFile(null);
      if (brief.referenceStoragePath) {
        const supabase = createBrowserSupabaseClient();
        if (supabase) {
          const dataUrl = await loadSiteReferenceDataUrl(
            supabase,
            brief.referenceStoragePath,
          );
          setReferenceImageDataUrl(dataUrl);
        }
      } else {
        setReferenceImageDataUrl(null);
      }
      if (brief.inspirationId) {
        setInspirationId(brief.inspirationId);
      } else {
        const matchedLook =
          INSPIRATION_OPTIONS.find((item) => item.style === existing?.theme.style) ??
          INSPIRATION_OPTIONS.find((item) => item.style === row.style) ??
          INSPIRATION_OPTIONS[0];
        setInspirationId(matchedLook.id);
      }
      if (brief.templateId || existing?.theme.templateId) {
        setTemplateId(
          resolveSiteTemplateId(brief.templateId ?? existing?.theme.templateId),
        );
      }
      if (existing) {
        const secondary =
          existing.theme.secondaryColor ??
          (existing.theme.primaryColor ? "#F4EFE7" : "#F4EFE7");
        setColorMode("custom");
        setBrandColorCount(3);
        setBrandColors(
          normalizeBrandColors(3, [
            existing.theme.primaryColor,
            secondary,
            existing.theme.accentColor,
          ]),
        );
      } else {
        const palette = defaultPaletteForStyle("luxury");
        setColorMode("palette");
        setPaletteId(palette.id);
        setBrandColorCount(3);
        setBrandColors([...palette.colors]);
      }
      mediaFitMigratedRef.current = false;
      const ready = existing
        ? withShowFullPhotos(withWorkingScrollNav(existing))
        : existing;
      if (ready) mediaFitMigratedRef.current = true;
      setEditConfig(ready);
      if (ready) {
        markStudioBaseline(ready);
        setGenerated(existing ? existing.sections.length > 1 : false);
        setSelectedSectionId(null);
      } else {
        studioBaselineRef.current = null;
        studioUndoStackRef.current = [];
        setStudioCanUndo(false);
        setStudioCanReset(false);
        setSelectedSectionId(null);
        setGenerated(false);
      }
      setStep(1);
    },
    [refreshMedia],
  );

  function startNewWebsite() {
    setSite(null);
    setMedia([]);
    studioBaselineRef.current = null;
    studioUndoStackRef.current = [];
    studioDraftCheckpointSectionRef.current = null;
    studioStarterCleanedRef.current = false;
    setStudioCanUndo(false);
    setStudioCanReset(false);
    setReferenceFile(null);
    setReferenceImageDataUrl(null);
    setReferenceRationale(null);
    setReferenceStoragePath(null);
    setBusinessName("");
    setSlug("");
    setSlugTouched(false);
    setBusinessType("");
    setDescription("");
    setServicesText("");
    setAddress("");
    setPhone("");
    setEmail("");
    setHours("");
    setInstagram("");
    setFacebook("");
    setTwitter("");
    setLinkedin("");
    setTiktok("");
    setYoutube("");
    setInspirationId(INSPIRATION_OPTIONS[0].id);
    {
      const palette = defaultPaletteForStyle(INSPIRATION_OPTIONS[0].style);
      setColorMode("palette");
      setPaletteId(palette.id);
      setBrandColorCount(3);
      setBrandColors([...palette.colors]);
    }
    setActivePhotoRole("front");
    setMediaDescription("");
    setGenerated(false);
    setEditConfig(null);
    mediaFitMigratedRef.current = false;
    setSelectedSectionId(null);
    setError(null);
    setStatus(null);
    setStep(1);
  }

  useEffect(() => {
    let active = true;

    void (async () => {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        if (active) {
          setError("Supabase env vars are missing. Add them to frontend/.env.");
          setLoading(false);
        }
        return;
      }

      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (!active) {
        return;
      }

      if (!currentUser) {
        router.replace("/owner/login");
        return;
      }

      setUser(currentUser);

      try {
        const owned = await listOwnedSites(supabase, currentUser.id);
        if (!active) {
          return;
        }
        setSites(owned);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load sites.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  const services = useMemo(
    () =>
      servicesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    [servicesText],
  );

  const assets = supabaseUrl ? mediaRowsToAssets(media, supabaseUrl) : {};

  /** Always show navbar/CTAs that scroll to real sections on this page. */
  const displayConfig = useMemo(
    () => (editConfig ? withWorkingScrollNav(editConfig, navLinks) : null),
    [editConfig, navLinks],
  );

  function dataUrlToFile(dataUrl: string, filename: string): File {
    const [header, payload] = dataUrl.split(",");
    const mime =
      /data:(.*?);/.exec(header ?? "")?.[1] ?? "image/png";
    const binary = atob(payload ?? "");
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], filename, { type: mime });
  }

  async function onEnhanceMedia(row: MediaRow) {
    setError(null);
    setStatus(null);
    if (row.type === "video") {
      setError("AI enhance works on photos only.");
      return;
    }
    if (!businessName.trim()) {
      setError("Add a business name before enhancing photos.");
      return;
    }
    if (!supabaseUrl) {
      setError("Supabase is not configured.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) {
      setError("You must be signed in.");
      return;
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (sessionError || !token) {
      setError("Your session expired. Sign in again.");
      router.replace("/owner/login");
      return;
    }

    setEnhancingId(row.id);
    try {
      let url = publicMediaUrl(supabaseUrl, row.storage_path);
      try {
        const { data, error: signError } = await supabase.storage
          .from(SITE_MEDIA_BUCKET)
          .createSignedUrl(row.storage_path, 60 * 30);
        if (!signError && data?.signedUrl) {
          url = data.signedUrl;
        }
      } catch {
        // keep public
      }

      const compressed = await compressImageUrlsForAi([url], 1);
      if (!compressed[0]) {
        throw new Error("Could not read that photo for enhance.");
      }

      const roleId =
        storyRoleFromDescription(row.description) ?? activePhotoRole;
      const role =
        STORY_PHOTO_ROLES.find((item) => item.id === roleId) ??
        STORY_PHOTO_ROLES[0];

      const enhanced = await enhanceOwnerImage(token, {
        imageDataUrl: compressed[0],
        businessName: businessName.trim(),
        businessType: businessType.trim() || undefined,
        roleHint: role.hint,
      });

      const { site: draft } = await ensureDraftSite();
      const fileName = `enhanced-${row.id.slice(0, 8)}.${
        enhanced.mimeType.includes("png") ? "png" : "jpg"
      }`;
      const nextFile = dataUrlToFile(enhanced.imageDataUrl, fileName);
      const { media: uploaded } = await uploadSiteMedia(supabase, {
        siteId: draft.id,
        file: nextFile,
        description: formatStoryMediaDescription(
          role.id,
          "AI polished",
          fileName,
        ),
      });
      setStatus(null);
      await refreshMedia(draft.id);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Could not enhance photo.");
      }
    } finally {
      setEnhancingId(null);
    }
  }

  async function ensureDraftSite(): Promise<{ site: SiteRow; created: boolean }> {
    if (site) {
      return { site, created: false };
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) {
      throw new Error("You must be signed in.");
    }
    if (!businessName.trim()) {
      throw new Error("Add your business name so we can save this website.");
    }
    const nextSlug = slug.trim() || slugify(businessName);
    if (!slug.trim()) {
      setSlug(nextSlug);
    }
    const created = await createOwnerSite(supabase, user.id, {
      businessName: businessName.trim(),
      slug: nextSlug,
      style: inspiration.style,
    });
    setSite(created);
    setSites((current) => [created, ...current.filter((row) => row.id !== created.id)]);
    const pendingFile =
      referenceFile ??
      (referenceImageDataUrl
        ? dataUrlToFile(referenceImageDataUrl, "reference.jpg")
        : null);
    if (pendingFile) {
      try {
        await saveReferenceScreenshot(
          created.id,
          pendingFile,
          referenceRationale,
        );
      } catch {
        // Screenshot still works in-session if storage upload fails.
      }
    }
    return { site: created, created: true };
  }

  async function onContinueFromBusiness(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setStatus(null);
    try {
      await ensureDraftSite();
      // Skip navbar wizard — menu is edited in Studio.
      await onStartSectionStudio();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save draft.");
    }
  }

  async function applyScreenshotMatch() {
    setError(null);
    setStatus(null);
    if (!referenceFile) {
      setError("Choose a screenshot first.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) {
      setError("You must be signed in.");
      return;
    }
    const {
      data: { session },
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (!token) {
      setError("Your session expired. Sign in again.");
      router.replace("/owner/login");
      return;
    }

    setReferenceBusy(true);
    try {
      const compressed = await fileToCompressedDataUrl(referenceFile);
      if (!compressed) {
        throw new Error(
          "Could not compress that screenshot. Try a PNG/JPEG under ~5MB.",
        );
      }
      setReferenceImageDataUrl(compressed);
      const result = await recommendFromReference(token, {
        businessName: businessName.trim() || undefined,
        businessType: businessType.trim() || undefined,
        style: inspiration.style,
        templateId: activeTemplate.id,
        imageDataUrl: compressed,
      });
      setTemplateId(result.templateId as SiteTemplateId);
      const matchedInspiration =
        INSPIRATION_OPTIONS.find((item) => item.style === result.style) ??
        inspiration;
      setInspirationId(matchedInspiration.id);
      setBrandColors([
        result.primaryColor,
        result.secondaryColor,
        result.accentColor,
      ]);
      setBrandColorCount(3);
      setColorMode("ai");
      setAiColorLabel("From reference");
      setAiColorRationale(result.rationale);
      setReferenceRationale(result.rationale);
      wizardFactsRef.current = {
        ...wizardFactsRef.current,
        referenceRationale: result.rationale || undefined,
      };
      const nextLinks = navLinksFromHints(result.navHints);
      setNavLinks(nextLinks);
      const siteId = site?.id;
      if (siteId) {
        try {
          await saveReferenceScreenshot(
            siteId,
            dataUrlToFile(compressed, "reference.jpg"),
            result.rationale,
          );
        } catch {
          // Keep the in-memory screenshot for this session.
        }
      }
      setStatus(null);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Reference recommend failed.");
      }
    } finally {
      setReferenceBusy(false);
    }
  }

  async function loadStudioCoachPlanForConfig(
    token: string,
    config: WebsiteConfig,
  ) {
    const local = buildStudioCoachPlan({
      businessName: businessName.trim() || site?.business_name || "My Business",
      businessType: businessType.trim() || undefined,
      description: description.trim() || undefined,
      services: services.length ? services : undefined,
      inspirationTitle: inspiration.title,
      inspirationHint: inspiration.hint,
      referenceRationale,
      presentTypes: config.sections.map((section) => section.type),
    });
    try {
      const remote = await fetchStudioCoachPlan(token, {
        businessName: businessName.trim() || site?.business_name || "My Business",
        businessType: businessType.trim() || undefined,
        description: description.trim() || undefined,
        services: services.length ? services : undefined,
        inspirationTitle: inspiration.title,
        inspirationHint: inspiration.hint,
        referenceRationale: referenceRationale || undefined,
        referenceImageDataUrl: referenceImageDataUrl || undefined,
        presentTypes: config.sections.map((section) => section.type),
        preferAi: true,
      });
      if (remote.steps?.length) {
        setStudioCoachPlan({
          summary: remote.summary,
          steps: remote.steps.map((step, index) => ({
            id: `coach-${step.sectionType}-${index}`,
            sectionType: step.sectionType as SectionType,
            title: step.title,
            action: step.action,
            goal: step.goal,
            needs: step.needs ?? [],
            referenceHint: step.referenceHint,
          })),
        });
        return;
      }
    } catch {
      // Fall back to local deterministic coach.
    }
    setStudioCoachPlan(local);
  }

  async function onStartSectionStudio() {
    setError(null);
    setStatus(null);
    if (!site && !businessName.trim()) {
      setStep(2);
      setError("Add your business name so we can save this website.");
      window.requestAnimationFrame(() => {
        document.getElementById("owner-business-name")?.focus();
      });
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) {
      setError("You must be signed in.");
      return;
    }
    const {
      data: { session },
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (!token) {
      setError("Your session expired. Sign in again.");
      router.replace("/owner/login");
      return;
    }

    setStudioBusy(true);
    try {
      const { site: draft } = await ensureDraftSite();

      // Returning from studio must NOT rebuild polished copy — but always drop
      // Contact (and other page sections) until the owner adds them via + Section.
      if (editConfig) {
        const cleanLinks = starterNavLinks(navLinks);
        setNavLinks(cleanLinks);
        const prunedConfig = pruneConfigToNavAndStarter(editConfig, cleanLinks);
        const synced = applyNavLinksToExistingConfig(prunedConfig, cleanLinks, {
          brandName: businessName.trim() || draft.business_name,
          navbarVariant: navVariant,
          // No solid CTA on the starter — text menu buttons are the nav.
          ctaLabel: "",
          ctaHref: "",
        });
        const themedConfig = withWorkingScrollNav(
          withThemeColors(synced, activeColors, activeTemplate.id),
          cleanLinks,
        );
        const updated = await updateOwnerSiteConfig(
          supabase,
          draft.id,
          persistConfig(themedConfig),
          inspiration.style,
        );
        setSite(updated);
        setSites((current) =>
          current.map((row) => (row.id === updated.id ? updated : row)),
        );
        editConfigRef.current = themedConfig;
        setEditConfig(themedConfig);
        markStudioBaseline(themedConfig);
        studioStarterCleanedRef.current = true;
        await loadStudioCoachPlanForConfig(token, themedConfig);
        const navbar = themedConfig.sections.find(
          (section) => section.type === "navbar",
        );
        if (navbar) setSelectedSectionId(navbar.id);
        setStudioNotice(null);
        setStep(4);
        return;
      }

      const imageCount = media.filter((row) => row.type !== "video").length;
      const videoCount = media.filter((row) => row.type === "video").length;
      // Always start studio as navbar + hero + footer. + Section adds the rest.
      const sectionPlan = defaultGuidedSectionTypes();
      const cleanLinks = starterNavLinks(navLinks);
      setNavLinks(cleanLinks);
      const result = await createDraftSkeleton(token, {
        businessName: businessName.trim() || draft.business_name,
        businessType: businessType.trim() || undefined,
        services: services.length ? services : undefined,
        style: inspiration.style,
        templateId: activeTemplate.id,
        sections: sectionPlan,
        primaryColor: themeFromBrand.primaryColor,
        secondaryColor: themeFromBrand.secondaryColor,
        accentColor: themeFromBrand.accentColor,
        imageCount,
        videoCount,
        navbarVariant: navVariant,
        navbarLinks: cleanLinks.map((link) => ({
          label: link.label,
          href: hrefFromNavLink(link),
        })),
        // Solid CTA is optional — leave off until the owner adds Visit / a CTA.
        navbarCtaLabel: "",
        navbarCtaHref: "",
        contact: {
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          hours: hours.trim() || undefined,
          instagram: instagram.trim() || undefined,
          facebook: facebook.trim() || undefined,
          twitter: twitter.trim() || undefined,
          linkedin: linkedin.trim() || undefined,
          tiktok: tiktok.trim() || undefined,
          youtube: youtube.trim() || undefined,
        },
      });
      const themedConfig = pruneConfigToNavAndStarter(
        withThemeColors(result.config, activeColors, activeTemplate.id),
        cleanLinks,
      );
      const updated = await updateOwnerSiteConfig(
        supabase,
        draft.id,
        persistConfig(themedConfig),
        inspiration.style,
      );
      setSite(updated);
      setSites((current) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
      editConfigRef.current = themedConfig;
      setEditConfig(themedConfig);
      markStudioBaseline(themedConfig);
      studioStarterCleanedRef.current = true;
      await loadStudioCoachPlanForConfig(token, themedConfig);
      const beats = studioBeatsForSections(
        themedConfig.sections.map((section) => section.type),
      );
      const navbar = themedConfig.sections.find(
        (section) => section.type === "navbar",
      );
      const firstStudio =
        navbar ??
        themedConfig.sections.find((section) =>
          beats.some((beat) => beat.type === section.type),
        );
      setSelectedSectionId(firstStudio?.id ?? themedConfig.sections[0]?.id ?? null);
      const firstBeat = beats.find((beat) => beat.type === firstStudio?.type) ?? beats[0];
      if (firstBeat?.storyRole) {
        setActivePhotoRole(firstBeat.storyRole);
      }
      setGenerated(true);
      setStudioNotice(null);
      setStep(4);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Could not build skeleton.");
      }
    } finally {
      setStudioBusy(false);
    }
  }

  async function onAddSection(input: {
    type: SectionType;
    sectionName?: string;
    fill?: "ready" | "blank";
    afterSectionId?: string | null;
  }) {
    if (!editConfig) {
      return;
    }
    setError(null);
    setStatus(null);

    const fill = input.fill ?? "blank";
    const sectionType =
      fill === "blank" ? CUSTOM_PAGE_SECTION_TYPE : input.type;
    const meta =
      ADDABLE_SECTION_TYPES.find((item) => item.type === sectionType) ??
      ADDABLE_SECTION_TYPES[0];
    const sectionName =
      input.sectionName?.trim() || meta.defaultButton || "Section";
    const brand = businessName.trim() || site?.business_name || "My Business";

    if (editConfig) {
      pushStudioUndo(editConfig);
    }

    if (sectionType === "footer") {
      const existingFooter = editConfig.sections.find(
        (section) => section.type === "footer",
      );
      if (existingFooter) {
        setSelectedSectionId(existingFooter.id);
        setStatus("Footer is already on the site — edit it from the Footer tab.");
        return;
      }
    }

    const stub = stubSectionForType(sectionType, brand);
    stub.id = nextSectionId(sectionType, editConfig.sections);
    stub.title = sectionType === "footer" ? "Footer" : sectionName;
    stub.studioMode = fill === "blank" ? "blank" : "ready";
    if (fill === "blank") {
      // Custom page — same idea as the main front: full-bleed photo + copy.
      stub.variant = "fullscreen-image";
      stub.props = {
        heading: sectionName,
        body: "",
        imageFit: "contain",
        imagePosition: "center",
        mediaVeil: "light",
      };
    } else if (sectionType === "footer") {
      const contact = editConfig.sections.find(
        (section) => section.type === "contact",
      );
      const from = (contact?.props ?? {}) as Record<string, unknown>;
      stub.variant = "mega-columns";
      stub.props = {
        brandName: brand,
        copyright: `© ${brand}`,
        sectionHeight: 1,
        address: typeof from.address === "string" ? from.address : undefined,
        phone: typeof from.phone === "string" ? from.phone : undefined,
        email: typeof from.email === "string" ? from.email : undefined,
        hours: typeof from.hours === "string" ? from.hours : undefined,
        social:
          from.social && typeof from.social === "object"
            ? (from.social as { [key: string]: string | undefined })
            : undefined,
      };
    } else if (
      sectionType === "about" ||
      sectionType === "gallery" ||
      sectionType === "services" ||
      sectionType === "pricing" ||
      sectionType === "testimonials" ||
      sectionType === "cta" ||
      sectionType === "contact"
    ) {
      // Ready-made keeps template structure; heading follows the owner's name.
      stub.props = { ...stub.props, heading: sectionName };
      const allowed = variantsForSection(sectionType, activeTemplate.id);
      if (allowed.length > 0) {
        stub.variant = allowed[0] as typeof stub.variant;
      }
    }
    delete stub.mediaIds;
    delete stub.mobileMediaIds;

    const placed = insertSectionAfter(
      editConfig,
      stub,
      input.afterSectionId ?? selectedSectionId,
    );
    const nextNavLinks: EditableNavLink[] =
      sectionType === "footer"
        ? navLinks
        : [
            ...navLinks,
            {
              label: sectionName,
              mode: "page",
              target: stub.id,
            },
          ];
    setNavLinks(nextNavLinks);
    const nextConfig = applyNavLinksToExistingConfig(placed, nextNavLinks, {
      brandName: brand,
      navbarVariant: navVariant,
    });

    editConfigRef.current = nextConfig;
    setEditConfig(nextConfig);
    setSelectedSectionId(stub.id);
    setStatus(null);

    const supabase = createBrowserSupabaseClient();
    if (supabase && site) {
      try {
        const updated = await updateOwnerSiteConfig(
          supabase,
          site.id,
          persistConfig(nextConfig),
          inspiration.style,
        );
        setSite(updated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save section.");
      }
    }
  }

  async function onDeleteSection(sectionId: string) {
    const current = editConfigRef.current;
    if (!current) return;

    const target = current.sections.find((section) => section.id === sectionId);
    if (!target) {
      setStudioNotice("That section is already gone.");
      return;
    }
    if (PROTECTED_SECTION_TYPES.has(target.type)) {
      setStudioNotice(
        "Top menu, main page, and footer stay on the site — delete other sections only.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete “${target.title?.trim() || target.type}”? You can Undo once after.`,
    );
    if (!confirmed) {
      setStudioNotice(null);
      return;
    }

    pushStudioUndo(current);
    let nextConfig = removeSectionFromConfig(current, sectionId);
    const nextNavLinks = navLinks.filter((link) => {
      const raw = link.target.replace(/^#/, "");
      return raw !== target.id;
    });
    setNavLinks(nextNavLinks);
    nextConfig = withWorkingScrollNav(
      applyNavLinksToExistingConfig(nextConfig, nextNavLinks, {
        brandName: businessName.trim() || site?.business_name || "My Business",
        navbarVariant: navVariant,
      }),
      nextNavLinks,
    );
    editConfigRef.current = nextConfig;
    setEditConfig(nextConfig);

    const remaining = nextConfig.sections.filter(
      (section) => !PROTECTED_SECTION_TYPES.has(section.type) || section.type === "navbar" || section.type === "hero",
    );
    const fallback =
      remaining.find((section) => section.type === "hero") ??
      remaining.find((section) => section.type === "navbar") ??
      nextConfig.sections[0];
    setSelectedSectionId(fallback?.id ?? null);
    setStudioNotice(null);

    const supabase = createBrowserSupabaseClient();
    if (supabase && site) {
      try {
        const updated = await updateOwnerSiteConfig(
          supabase,
          site.id,
          persistConfig(nextConfig),
          inspiration.style,
        );
        setSite(updated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save after delete.");
      }
    }
  }

  async function onRegenerateActiveSection() {
    if (!editConfig || !selectedSectionId || !user) {
      return;
    }
    setError(null);
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }
    const {
      data: { session },
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (!token) {
      setError("Your session expired. Sign in again.");
      return;
    }
    if (editConfig) {
      pushStudioUndo(editConfig);
    }
    setStudioBusy(true);
    try {
      const result = await regenerateSiteSection(token, {
        config: editConfig,
        sectionId: selectedSectionId,
        businessName: businessName.trim() || site?.business_name || "My Business",
        businessType: businessType.trim() || undefined,
        description: description.trim() || undefined,
        services: services.length ? services : undefined,
        inspirationHint: [STORY_GENERATION_HINT, inspiration.hint].join(" "),
        media: media.map((row) => ({
          id: row.id,
          description: row.description,
          kind: row.type,
        })),
        contact: {
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          hours: hours.trim() || undefined,
          instagram: instagram.trim() || undefined,
          facebook: facebook.trim() || undefined,
          twitter: twitter.trim() || undefined,
          linkedin: linkedin.trim() || undefined,
          tiktok: tiktok.trim() || undefined,
          youtube: youtube.trim() || undefined,
        },
      });
      const themed = withWorkingScrollNav(
        withThemeColors(result.config, activeColors, activeTemplate.id),
        navLinks,
      );
      if (site) {
        const updated = await updateOwnerSiteConfig(
          supabase,
          site.id,
          persistConfig(themed),
          inspiration.style,
        );
        setSite(updated);
      }
      setEditConfig(themed);
      setStatus(null);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Section regenerate failed.");
      }
    } finally {
      setStudioBusy(false);
    }
  }

  function onStudioContinue() {
    if (!editConfig || !selectedSectionId) {
      return;
    }
    const beats = studioBeatsForSections(
      editConfig.sections.map((section) => section.type),
    );
    const studioSections = editConfig.sections.filter((section) =>
      beats.some((beat) => beat.type === section.type),
    );
    const index = studioSections.findIndex(
      (section) => section.id === selectedSectionId,
    );
    const next = studioSections[index + 1];
    if (!next) {
      setStep(5);
      setStatus(null);
      return;
    }
    setSelectedSectionId(next.id);
    const beat = beats.find((item) => item.type === next.type);
    if (beat?.storyRole) {
      setActivePhotoRole(beat.storyRole);
    }
  }

  function studioCanContinue(): boolean {
    if (!editConfig || !selectedSectionId) {
      return false;
    }
    const section = editConfig.sections.find(
      (item) => item.id === selectedSectionId,
    );
    if (!section) {
      return false;
    }
    const beat = studioBeatsForSections(
      editConfig.sections.map((item) => item.type),
    ).find((item) => item.type === section.type);
    if (!beat || beat.minPhotos <= 0) {
      return true;
    }
    return (section.mediaIds?.length ?? 0) >= beat.minPhotos;
  }

  async function onDeleteMedia(row: MediaRow) {
    setError(null);
    setStatus(null);
    const label = row.description || row.id;
    if (!window.confirm(`Delete “${label}”? This cannot be undone.`)) {
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }
    setDeletingId(row.id);
    try {
      await deleteSiteMedia(supabase, row);
      setStatus(null);
      if (site) {
        await refreshMedia(site.id);
      }
      setEditConfig((current) => {
        if (!current) {
          return current;
        }
        return {
          ...current,
          sections: current.sections.map((section) => {
            const inDesktop = section.mediaIds?.includes(row.id);
            const inMobile = section.mobileMediaIds?.includes(row.id);
            if (!inDesktop && !inMobile) {
              return section;
            }
            const nextIds = (section.mediaIds ?? []).filter(
              (id) => id !== row.id,
            );
            const nextMobile = (section.mobileMediaIds ?? []).filter(
              (id) => id !== row.id,
            );
            return {
              ...section,
              mediaIds: nextIds.length > 0 ? nextIds : undefined,
              mobileMediaIds: nextMobile.length > 0 ? nextMobile : undefined,
            };
          }),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  async function uploadSelectedFiles(selected: File[]): Promise<string[]> {
    setError(null);
    setStatus(null);

    try {
      if (selected.length === 0) {
        setError("Choose one or more photos to upload.");
        return [];
      }
      const { site: draft } = await ensureDraftSite();
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError("Supabase is not configured.");
        return [];
      }
      setUploading(true);
      const roleMeta =
        STORY_PHOTO_ROLES.find((item) => item.id === activePhotoRole) ??
        STORY_PHOTO_ROLES[0];
      let uploadedCount = 0;
      const uploadedIds: string[] = [];
      for (const nextFile of selected) {
        const description = formatStoryMediaDescription(
          activePhotoRole,
          mediaDescription.trim() || undefined,
          nextFile.name,
        );
        const { media: uploaded } = await uploadSiteMedia(supabase, {
          siteId: draft.id,
          file: nextFile,
          description,
        });
        uploadedIds.push(uploaded.id);
        uploadedCount += 1;
      }
      setMediaDescription("");
      setStatus(null);
      await refreshMedia(draft.id);

      // Do not attach IDs here. SectionEditor assigns desktop vs phone slots
      // so a Phone-view upload cannot overwrite tablet/laptop/desktop photos.
      return uploadedIds;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      return [];
    } finally {
      setUploading(false);
    }
  }

  async function onGenerate() {
    setError(null);
    setStatus(null);

    if (!storyMediaReady) {
      setError(
        `Add at least ${STORY_MIN_PHOTOS_PER_BEAT} photo to each story beat (front, offer, about, extra) before generate.`,
      );
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) {
      setError("You must be signed in.");
      return;
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (sessionError || !token) {
      setError("Your session expired. Sign in again.");
      router.replace("/owner/login");
      return;
    }

    setGenerating(true);
    try {
      const { site: draft } = await ensureDraftSite();
      const result = await generateSiteConfig(token, {
        businessName: businessName.trim() || draft.business_name,
        businessType: businessType.trim() || undefined,
        description: description.trim() || undefined,
        services: services.length ? services : undefined,
        style: inspiration.style,
        templateId: activeTemplate.id,
        inspirationHint: [
          STORY_GENERATION_HINT,
          inspiration.hint,
          `Site template: ${activeTemplate.label}.`,
          `Owner navbar buttons only (do not invent extra menu items): ${navLinks
            .map((link) => `${link.label}->${hrefFromNavLink(link)}`)
            .join(", ") || "none"}.`,
          `Owner brand colors (${activeColors.length}): background ${activeColors[0]}, ink ${activeColors[1] ?? ""}, accent ${activeColors[2] ?? activeColors[1] ?? ""}.`,
        ].join(" "),
        // Sections follow the owner's menu choices — not a fixed winery recipe.
        sections: sectionsFromNavLinks(navLinks),
        contact: {
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          hours: hours.trim() || undefined,
          instagram: instagram.trim() || undefined,
          facebook: facebook.trim() || undefined,
          twitter: twitter.trim() || undefined,
          linkedin: linkedin.trim() || undefined,
          tiktok: tiktok.trim() || undefined,
          youtube: youtube.trim() || undefined,
        },
        media: media.map((row) => ({
          id: row.id,
          description: row.description,
          kind: row.type,
        })),
        slug: draft.slug,
        persist: false,
      });

      const themedConfig = withWorkingScrollNav(
        withThemeColors(
          {
            ...result.config,
            theme: {
              ...result.config.theme,
              visualQaPassed: false,
            },
          },
          activeColors,
          activeTemplate.id,
        ),
        navLinks,
      );
      const updated = await updateOwnerSiteConfig(
        supabase,
        draft.id,
        persistConfig(themedConfig),
        inspiration.style,
      );
      setSite(updated);
      setSites((current) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
      setEditConfig(themedConfig);
      setSelectedSectionId(themedConfig.sections[0]?.id ?? null);
      setGenerated(true);
      setStatus(
        `Generated ${result.sectionCount} sections. Capturing preview for AI visual QA…`,
      );
      setStep(5);
      setPendingVisualQa(true);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Generation failed.");
      }
    } finally {
      setGenerating(false);
    }
  }

  const runVisualQaPass = useCallback(async () => {
    if (!site || !editConfig || !user) {
      return false;
    }
    const root = previewRootRef.current;
    if (!root) {
      setError("Preview is not ready for visual QA yet. Open Edit sections and try Publish again.");
      return false;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return false;
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (sessionError || !token) {
      setError("Your session expired. Sign in again.");
      router.replace("/owner/login");
      return false;
    }

    setVisualQaRunning(true);
    setError(null);
    setStatus("AI is reviewing the rendered snapshot before publish…");
    try {
      // Let images/fonts settle before capture.
      await new Promise((resolve) => setTimeout(resolve, 700));
      // Prefer the live iframe document (same as studio) over the outer shell.
      const iframe = root.querySelector("iframe");
      const iframeDoc = iframe?.contentDocument;
      const captureTarget =
        iframeDoc?.documentElement ?? iframeDoc?.body ?? root;
      const imageDataUrl = await captureSiteSnapshot(captureTarget);
      const qa = await runVisualSiteQa(token, {
        config: editConfig,
        imageDataUrl,
        allowedMediaIds: media.map((row) => row.id),
      });
      const fixed = withWorkingScrollNav(
        withThemeColors(qa.config, activeColors, activeTemplate.id),
        navLinks,
      );
      fixed.theme.visualQaPassed = true;
      const updated = await updateOwnerSiteConfig(
        supabase,
        site.id,
          persistConfig(fixed),
        inspiration.style,
      );
      setSite(updated);
      setSites((current) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
      setEditConfig(fixed);
      setStatus(null);
      return true;
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Visual QA failed.");
      }
      return false;
    } finally {
      setVisualQaRunning(false);
      setPendingVisualQa(false);
    }
  }, [
    site,
    editConfig,
    user,
    media,
    activeColors,
    activeTemplate.id,
    inspiration.style,
    router,
    navLinks,
  ]);

  // One-shot: legacy cover crops → show-full (% width, full photo) for media bands.
  useEffect(() => {
    if (!editConfig || mediaFitMigratedRef.current) {
      return;
    }
    mediaFitMigratedRef.current = true;
    const next = withShowFullPhotos(editConfig);
    if (next === editConfig) {
      return;
    }
    editConfigRef.current = next;
    // One-shot persist of the legacy crop migration.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- migrate once
    setEditConfig(next);
  }, [editConfig]);

  // One-shot: strip legacy auto-Contact the first time studio opens this session.
  // Do not re-run after the owner adds Contact via + Section.
  useEffect(() => {
    if (step !== 4 || !editConfig || studioStarterCleanedRef.current) {
      return;
    }
    const hasContact = editConfig.sections.some(
      (section) => section.type === "contact",
    );
    if (!hasContact) {
      studioStarterCleanedRef.current = true;
      return;
    }
    const cleanLinks = starterNavLinks(navLinks);
    const pruned = pruneConfigToNavAndStarter(editConfig, cleanLinks);
    studioStarterCleanedRef.current = true;
    if (pruned.sections.some((section) => section.type === "contact")) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot starter cleanup
    setNavLinks(cleanLinks);
    editConfigRef.current = pruned;
    setEditConfig(pruned);
    markStudioBaseline(pruned);
    setStudioNotice(null);
    if (site) {
      const supabase = createBrowserSupabaseClient();
      if (supabase) {
        void updateOwnerSiteConfig(
          supabase,
          site.id,
          persistConfig(pruned),
          inspiration.style,
        ).then((updated) => {
          setSite(updated);
          setSites((current) =>
            current.map((row) => (row.id === updated.id ? updated : row)),
          );
        });
      }
    }
    // Intentionally one-shot on first studio entry; navLinks/editConfig omitted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    if (!pendingVisualQa || !editConfig || step !== 5) {
      return;
    }
    // Clear on next tick so editConfig updates from QA do not re-trigger.
    const timer = window.setTimeout(() => {
      setPendingVisualQa(false);
      void runVisualQaPass();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pendingVisualQa, editConfig, step, runVisualQaPass]);

  async function onSaveSection(nextSection: SiteSection) {
    const current = editConfigRef.current ?? editConfig;
    if (!site || !current) {
      setError("No draft config to update.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setSavingSection(true);
    setError(null);
    setStatus(null);
    try {
      const nextConfig = withWorkingScrollNav(
        replaceSectionInConfig(current, nextSection),
        navLinks,
      );
      nextConfig.theme = {
        ...nextConfig.theme,
        visualQaPassed: false,
      };
      const validated = await validateSiteConfig(nextConfig);
      const updated = await updateOwnerSiteConfig(
        supabase,
        site.id,
        persistConfig(validated.config),
      );
      setSite(updated);
      const saved = withWorkingScrollNav(validated.config, navLinks);
      editConfigRef.current = saved;
      setEditConfig(saved);
      // Next edits are a new undo group, starting from this saved version.
      studioDraftCheckpointSectionRef.current = null;
      setStatus(null);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Could not save section.");
      }
    } finally {
      setSavingSection(false);
    }
  }

  const loadSectionTips = useCallback(
    async (input: {
      sectionType: string;
      sectionId: string;
      sectionTitle?: string;
      sectionImageDataUrl?: string | null;
      variant?: string;
      templateId?: string;
      previewDevice?: string;
      photoCount?: number;
      videoCount?: number;
      allowedVariants?: string[];
      presentSectionTypes?: string[];
      editorState?: Record<string, string>;
    }) => {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) return [];
      const {
        data: { session },
      } = await supabase.auth.refreshSession();
      const token = session?.access_token;
      if (!token) return [];
      let reference = referenceImageDataUrl;
      if (!reference && referenceFile) {
        reference = await fileToCompressedDataUrl(referenceFile);
        if (reference) setReferenceImageDataUrl(reference);
      }
      const result = await fetchSectionTips(token, {
        sectionType: input.sectionType,
        sectionTitle: input.sectionTitle,
        businessName:
          businessName.trim() || site?.business_name || "My Business",
        businessType: businessType.trim() || undefined,
        templateId: input.templateId,
        variant: input.variant,
        previewDevice: input.previewDevice,
        photoCount: input.photoCount,
        videoCount: input.videoCount,
        allowedVariants: input.allowedVariants,
        presentSectionTypes: input.presentSectionTypes,
        editorState: input.editorState,
        referenceImageDataUrl: reference,
        sectionImageDataUrl: input.sectionImageDataUrl,
      });
      return result.tips ?? [];
    },
    [
      referenceImageDataUrl,
      referenceFile,
      businessName,
      businessType,
      site?.business_name,
    ],
  );

  function onBrandCountChange(count: BrandColorCount) {
    setColorMode("custom");
    setBrandColorCount(count);
    setBrandColors((current) => normalizeBrandColors(count, current));
  }

  function onBrandColorChange(index: number, color: string) {
    setColorMode("custom");
    setBrandColors((current) => {
      const next = [...current];
      next[index] = color;
      return next;
    });
  }

  async function onRequestAiColors() {
    setError(null);
    setStatus(null);

    if (!businessName.trim()) {
      setError("Add a business name before asking for AI colors.");
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase || !user) {
      setError("You must be signed in.");
      return;
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.refreshSession();
    const token = session?.access_token;
    if (sessionError || !token) {
      setError("Your session expired. Sign in again.");
      router.replace("/owner/login");
      return;
    }

    setAiColorsBusy(true);
    try {
      // Prefer uploaded site photos; else the reference screenshot; else style-only.
      let imageDataUrls: string[] = [];
      const imageRows = media.filter((row) => row.type !== "video").slice(0, 4);
      if (imageRows.length > 0 && supabaseUrl) {
        const urls: string[] = [];
        for (const row of imageRows) {
          let url = publicMediaUrl(supabaseUrl, row.storage_path);
          try {
            const { data, error: signError } = await supabase.storage
              .from(SITE_MEDIA_BUCKET)
              .createSignedUrl(row.storage_path, 60 * 30);
            if (!signError && data?.signedUrl) {
              url = data.signedUrl;
            }
          } catch {
            // keep public URL
          }
          urls.push(url);
        }
        imageDataUrls = await compressImageUrlsForAi(urls, 4);
      } else if (referenceFile) {
        const compressed = await fileToCompressedDataUrl(referenceFile);
        if (compressed) {
          imageDataUrls = [compressed];
        }
      }

      const result = await recommendThemeColors(token, {
        businessName: businessName.trim(),
        businessType: businessType.trim() || undefined,
        description: description.trim() || undefined,
        style: inspiration.style,
        templateId: activeTemplate.id,
        styleHint: [
          inspiration.hint,
          `Template: ${activeTemplate.label} (${activeTemplate.category}).`,
          activeTemplate.blurb,
        ]
          .filter(Boolean)
          .join(" "),
        imageDataUrls: imageDataUrls.length ? imageDataUrls : undefined,
      });

      setColorMode("ai");
      setBrandColorCount(3);
      setBrandColors([
        normalizeHexColor(result.primaryColor),
        normalizeHexColor(result.secondaryColor),
        normalizeHexColor(result.accentColor),
      ]);
      setAiColorLabel(result.label);
      setAiColorRationale(result.rationale || null);
      setStatus(null);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError(
          err instanceof Error ? err.message : "Could not recommend colors.",
        );
      }
    } finally {
      setAiColorsBusy(false);
    }
  }

  async function onPublish() {
    setError(null);
    setStatus(null);
    if (!site) {
      setError("No site to publish.");
      return;
    }
    if (!editConfig) {
      setError("Generate and pass visual QA before publishing.");
      return;
    }
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    // Block garbage publishes: require a successful snapshot QA pass.
    if (!editConfig.theme.visualQaPassed) {
      setStep(5);
      const ok = await runVisualQaPass();
      if (!ok) {
        return;
      }
    }

    setPublishing(true);
    try {
      const published = await publishOwnerSite(supabase, site.id);
      setSite(published);
      setSites((current) =>
        current.map((row) => (row.id === published.id ? published : row)),
      );
      setStatus(`Published at /site/${published.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed.");
    } finally {
      setPublishing(false);
    }
  }

  async function onDeleteWebsite() {
    if (!site || !user) {
      setError("Pick a saved website to delete.");
      return;
    }
    const label = site.business_name.trim() || site.slug;
    if (
      !window.confirm(
        `Delete “${label}”? This removes the website and its photos. It cannot be undone.`,
      )
    ) {
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setError(null);
    setStatus(null);
    setDeletingSite(true);
    try {
      await deleteOwnerSite(supabase, user.id, site.id);
      const { remaining, next } = sitesAfterDelete(sites, site.id);
      setSites(remaining);
      if (next) {
        await loadSiteIntoWizard(next);
      } else {
        startNewWebsite();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete website.");
    } finally {
      setDeletingSite(false);
    }
  }

  async function onSignOut() {
    const supabase = createBrowserSupabaseClient();
    await supabase?.auth.signOut();
    router.push("/owner/login");
  }

  if (loading) {
    return (
      <main className="owner-shell">
        <p className="text-sm owner-muted-text">Loading workspace…</p>
      </main>
    );
  }

  return (
    <main className="owner-shell">
      <div className="relative mx-auto max-w-5xl">
        <OwnerTopBar active="create" onSignOut={() => void onSignOut()} />

        <section className="owner-panel mt-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-[16rem] flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#0f766e]">
              Your websites · {sites.length}
            </p>
            <label className="owner-label mt-3">
              Active site
              <select
                className="owner-input mt-2"
                value={site?.id ?? ""}
                onChange={(event) => {
                  const next = sites.find((row) => row.id === event.target.value);
                  if (next) {
                    void loadSiteIntoWizard(next);
                    setStatus(null);
                  }
                }}
              >
                {!site ? (
                  <option value="">New website (unsaved)</option>
                ) : null}
                {sites.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.business_name} · /{row.slug} · {row.status}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={startNewWebsite}
              className="owner-btn-primary owner-btn-compact"
            >
              New
            </button>
            <button
              type="button"
              onClick={() => void onDeleteWebsite()}
              disabled={!site || deletingSite}
              className="owner-btn-ghost owner-btn-compact text-[#b91c1c] disabled:opacity-50"
            >
              {deletingSite ? "Deleting…" : "Delete"}
            </button>
          </div>
        </section>

        <header className="mt-10 max-w-2xl">
          <h1 className="owner-heading text-4xl tracking-tight sm:text-5xl">
            {site ? "Edit your website" : "Create your website"}
          </h1>
        </header>

        <nav className="mt-8 flex flex-wrap gap-2" aria-label="Wizard steps">
          {STEPS.map((item, index) => {
            const active = step === item.id;
            const done = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 4 && !editConfig) {
                    void onStartSectionStudio();
                    return;
                  }
                  if (item.id === 4 && editConfig && !studioBaselineRef.current) {
                    markStudioBaseline(editConfig);
                  }
                  setStep(item.id);
                  if (item.id === 5 && editConfig && !selectedSectionId) {
                    setSelectedSectionId(editConfig.sections[0]?.id ?? null);
                  }
                }}
                className={`owner-step ${
                  active ? "owner-step-active" : done ? "owner-step-done" : ""
                }`}
              >
                {index + 1}. {item.label}
              </button>
            );
          })}
        </nav>

        {error ? (
          <div
            role="alert"
            className="owner-alert-error mt-6 flex items-start justify-between gap-3"
          >
            <p>{friendlyOwnerMessage(error)}</p>
            <button
              type="button"
              className="shrink-0 text-xs font-semibold uppercase tracking-wide text-[#991b1b]/70 hover:text-[#991b1b]"
              onClick={() => setError(null)}
            >
              Dismiss
            </button>
          </div>
        ) : null}
        {status ? <p className="owner-alert-ok mt-6">{status}</p> : null}

        {step === 1 ? (
          <section className="mt-10 space-y-8">
            <div className="max-w-2xl">
              <h2 className="owner-heading text-2xl">Pick a look</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {INSPIRATION_OPTIONS.map((option) => {
                const selected = option.id === inspirationId;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onInspirationChange(option.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-[#0f766e] ring-2 ring-[#0f766e]/30"
                        : "border-[#e2e8f0] hover:border-[#cbd5e1]"
                    }`}
                  >
                    <div
                      className="mb-3 h-16 rounded-xl"
                      style={{ background: option.swatch }}
                    />
                    <p className="font-semibold text-[#0f172a]">{option.title}</p>
                    <p className="mt-1 text-sm text-[#64748b]">{option.blurb}</p>
                  </button>
                );
              })}
            </div>
            <div className="owner-panel max-w-xl space-y-4">
              <h3 className="text-sm font-semibold text-[#0f172a]">
                Reference website
              </h3>
              <p className="text-sm owner-muted-text">
                Screenshot of a site you like. AI matches one of our layouts and
                colors — it does not copy the site.
              </p>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  setReferenceFile(event.target.files?.[0] ?? null);
                  setReferenceRationale(null);
                  setReferenceImageDataUrl(null);
                }}
              />
              {referenceImageDataUrl ? (
                <div className="flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={referenceImageDataUrl}
                    alt="Reference website screenshot"
                    className="h-16 w-24 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 space-y-2">
                    <p className="text-sm text-[#0f172a]">
                      Layout: {activeTemplate.label}
                    </p>
                    <div className="flex gap-1.5" aria-label="Matched colors">
                      {activeColors.slice(0, 3).map((color) => (
                        <span
                          key={color}
                          className="h-5 w-5 rounded-full border border-[#e2e8f0]"
                          style={{ background: color }}
                        />
                      ))}
                    </div>
                    {referenceRationale ? (
                      <p className="text-sm text-[#64748b]">{referenceRationale}</p>
                    ) : null}
                  </div>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="owner-btn-ghost"
                  disabled={referenceBusy || !referenceFile}
                  onClick={() => void applyScreenshotMatch()}
                >
                  {referenceBusy ? "Reading screenshot…" : "Use reference"}
                </button>
                <button
                  type="button"
                  className="owner-btn-primary"
                  onClick={() => setStep(2)}
                >
                  Continue to brief
                </button>
              </div>
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <form
            onSubmit={onContinueFromBusiness}
            className="mt-10 grid gap-6 lg:grid-cols-2"
          >
            <section className="owner-panel space-y-5">
              <h2 className="owner-heading text-2xl">
                Business brief
              </h2>
              <Field label="Business name">
                <input
                  id="owner-business-name"
                  required
                  value={businessName}
                  onChange={(event) => {
                    const next = event.target.value;
                    setBusinessName(next);
                    if (!slugTouched) {
                      setSlug(slugify(next));
                    }
                  }}
                  className="owner-input"
                />
              </Field>
              <Field
                label="Public slug"
                hint={`Live URL after publish: /site/${slug || "your-slug"}`}
              >
                <input
                  required
                  value={slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(slugify(event.target.value));
                  }}
                  className="owner-input"
                />
              </Field>
              <Field label="Business type">
                <input
                  value={businessType}
                  onChange={(event) => setBusinessType(event.target.value)}
                  placeholder="Cafe, salon, fitness studio…"
                  className="owner-input"
                />
              </Field>
              <Field label="What should the site say?">
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={4}
                  className="owner-input resize-y"
                />
              </Field>
              <Field label="Services (one per line)">
                <textarea
                  value={servicesText}
                  onChange={(event) => setServicesText(event.target.value)}
                  rows={4}
                  className="owner-input resize-y"
                />
              </Field>
            </section>

            <section className="owner-panel space-y-5">
              <h2 className="owner-heading text-2xl">
                Contact
              </h2>
              <Field label="Address">
                <input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  className="owner-input"
                />
              </Field>
              <Field label="Phone">
                <input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="owner-input"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="owner-input"
                />
              </Field>
              <Field label="Hours">
                <input
                  value={hours}
                  onChange={(event) => setHours(event.target.value)}
                  className="owner-input"
                />
              </Field>
              <div className="border-t border-[#e2e8f0] pt-5">
                <h3 className="owner-heading text-lg">Social links</h3>
                <p className="mt-1 text-sm owner-muted-text">
                  Optional. Add any profiles you want shown in Contact.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Instagram">
                    <input
                      value={instagram}
                      onChange={(event) => setInstagram(event.target.value)}
                      placeholder="https://instagram.com/…"
                      className="owner-input"
                    />
                  </Field>
                  <Field label="Facebook">
                    <input
                      value={facebook}
                      onChange={(event) => setFacebook(event.target.value)}
                      placeholder="https://facebook.com/…"
                      className="owner-input"
                    />
                  </Field>
                  <Field label="X / Twitter">
                    <input
                      value={twitter}
                      onChange={(event) => setTwitter(event.target.value)}
                      placeholder="https://x.com/…"
                      className="owner-input"
                    />
                  </Field>
                  <Field label="LinkedIn">
                    <input
                      value={linkedin}
                      onChange={(event) => setLinkedin(event.target.value)}
                      placeholder="https://linkedin.com/…"
                      className="owner-input"
                    />
                  </Field>
                  <Field label="TikTok">
                    <input
                      value={tiktok}
                      onChange={(event) => setTiktok(event.target.value)}
                      placeholder="https://tiktok.com/@…"
                      className="owner-input"
                    />
                  </Field>
                  <Field label="YouTube">
                    <input
                      value={youtube}
                      onChange={(event) => setYoutube(event.target.value)}
                      placeholder="https://youtube.com/…"
                      className="owner-input"
                    />
                  </Field>
                </div>
              </div>
              <div className="border-t border-[#e2e8f0] pt-5">
                <h3 className="mb-3 text-sm font-semibold text-[#0f172a]">
                  Brand colors
                </h3>
                <BrandColorPicker
                  style={inspiration.style}
                  mode={colorMode}
                  paletteId={paletteId}
                  count={brandColorCount}
                  colors={brandColors}
                  aiLabel={aiColorLabel}
                  aiRationale={aiColorRationale}
                  aiBusy={aiColorsBusy}
                  onModeChange={setColorMode}
                  onPaletteChange={applyPalette}
                  onCountChange={onBrandCountChange}
                  onColorChange={onBrandColorChange}
                  onRequestAiColors={() => void onRequestAiColors()}
                />
              </div>
              <button
                type="submit"
                className="owner-btn-primary mt-4 w-full sm:w-auto"
                disabled={studioBusy}
              >
                {studioBusy
                  ? "Opening studio…"
                  : site
                    ? "Continue to studio"
                    : "Save draft & open studio"}
              </button>
            </section>
          </form>
        ) : null}

        {step === 4 && displayConfig && editConfig ? (
          <SectionStudio
            config={displayConfig}
            mediaById={assets}
            activeSectionId={selectedSectionId ?? displayConfig.sections[0]?.id ?? ""}
            busy={studioBusy || savingSection}
            onBack={() => setStep(2)}
            onSelectSection={(sectionId) => {
              studioDraftCheckpointSectionRef.current = null;
              setSelectedSectionId(sectionId);
              const section = displayConfig.sections.find((s) => s.id === sectionId);
              const beat = studioBeatsForSections(
                displayConfig.sections.map((s) => s.type),
              ).find((item) => item.type === section?.type);
              if (beat?.storyRole) {
                setActivePhotoRole(beat.storyRole);
              }
            }}
            onDraftChange={(section) => {
              const previous = editConfigRef.current;
              if (!previous) return;
              const checkpointId = studioDraftCheckpointSectionRef.current;
              if (shouldPushSectionDraftUndo(checkpointId, section.id)) {
                pushStudioUndo(previous);
                studioDraftCheckpointSectionRef.current = section.id;
              }
              const prior =
                previous.sections.find((item) => item.id === section.id) ??
                (checkpointId
                  ? previous.sections.find((item) => item.id === checkpointId)
                  : undefined);
              if (section.type === "navbar") {
                const links = (
                  section.props as {
                    links?: { label?: string; href?: string }[];
                  }
                ).links;
                setNavLinks(editableNavLinksFromHrefLinks(links));
              }
              const needsRewrite =
                Boolean(prior) &&
                (prior!.type !== section.type || prior!.id !== section.id);
              let next = needsRewrite
                ? rewriteSectionInConfig(previous, prior!.id, section)
                : replaceSectionInConfig(previous, section);
              if (needsRewrite) {
                setSelectedSectionId(section.id);
              }
              // Keep menu button label in sync with the owner's section name.
              const named =
                section.title?.trim() &&
                !PROTECTED_SECTION_TYPES.has(section.type)
                  ? section.title.trim()
                  : null;
              if (named) {
                setNavLinks((current) =>
                  current.map((link) => {
                    const target = link.target.replace(/^#/, "");
                    const matches =
                      link.mode === "page" &&
                      (target === section.id || target === prior?.id);
                    return matches ? { ...link, label: named } : link;
                  }),
                );
                next = {
                  ...next,
                  sections: next.sections.map((item) => {
                    if (item.type !== "navbar") return item;
                    const links = (item.props.links ?? []).map((link) => {
                      const href = String(link.href || "");
                      const match =
                        href === `#${section.id}` ||
                        (prior ? href === `#${prior.id}` : false);
                      return match ? { ...link, label: named } : link;
                    });
                    return {
                      ...item,
                      props: { ...item.props, links },
                    };
                  }),
                };
              }
              editConfigRef.current = next;
              setEditConfig(next);
            }}
            onSaveSection={onSaveSection}
            onRegenerate={() => void onRegenerateActiveSection()}
            uploading={uploading}
            onUploadFiles={(files) => uploadSelectedFiles(files)}
            onAddSection={(input) => void onAddSection(input)}
            onDeleteSection={(sectionId) => void onDeleteSection(sectionId)}
            onMoveSection={(sectionId, direction) => {
              const current = editConfigRef.current;
              if (!current) return;
              pushStudioUndo(current);
              const next = moveSection(current, sectionId, direction);
              editConfigRef.current = next;
              setEditConfig(next);
            }}
            onUndo={onStudioUndo}
            onReset={onStudioReset}
            canUndo={studioCanUndo}
            canReset={studioCanReset}
            historyEpoch={studioHistoryEpoch}
            notice={studioNotice}
            onDismissNotice={() => setStudioNotice(null)}
            coachPlan={studioCoachPlan}
            onRecommendPhoneFocus={async ({ imageDataUrl, sectionType }) => {
              const supabase = createBrowserSupabaseClient();
              if (!supabase) {
                throw new Error("Supabase is not configured.");
              }
              const {
                data: { session },
                error: sessionError,
              } = await supabase.auth.refreshSession();
              const token = session?.access_token;
              if (sessionError || !token) {
                throw new Error("Sign in again to use phone focus.");
              }
              const result = await recommendPhoneFocus(token, {
                imageDataUrl,
                businessName:
                  businessName.trim() || site?.business_name || "My Business",
                businessType: businessType.trim() || undefined,
                sectionType,
              });
              return {
                imagePosition: result.imagePosition,
                rationale: result.rationale,
              };
            }}
            onContinue={onStudioContinue}
            canContinue={studioCanContinue()}
            onLoadSectionTips={loadSectionTips}
          />
        ) : null}

        {step === 4 && !editConfig ? (
          <section className="mt-10 owner-panel">
            <p className="text-sm text-[#475569]">
              No site draft in studio yet. Finish the brief, then open studio.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="owner-btn-ghost"
                onClick={() => setStep(2)}
              >
                Back to brief
              </button>
              <button
                type="button"
                className="owner-btn-primary"
                disabled={studioBusy}
                onClick={() => void onStartSectionStudio()}
              >
                {studioBusy ? "Opening studio…" : "Open studio"}
              </button>
            </div>
          </section>
        ) : null}

        {step === 5 && !editConfig ? (
          <section className="mt-10 owner-panel space-y-4">
            <p className="text-sm owner-muted-text">
              Finish the studio first, then review and publish here.
            </p>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="owner-btn-primary"
            >
              Go to studio
            </button>
          </section>
        ) : null}

      </div>

      {/* Same full-viewport iframe preview as studio — not the old max-w-5xl SiteRenderer. */}
      {step === 5 && editConfig ? (
        <div className="fixed inset-0 z-30 flex flex-col bg-[#0f172a]">
          <header className="z-40 shrink-0 border-b border-[#e2e8f0] bg-white text-[#0f172a]">
            <div className="flex h-12 items-center gap-2 px-3 sm:px-4">
              <button
                type="button"
                className="shrink-0 rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1]"
                onClick={() => setStep(4)}
              >
                Back to studio
              </button>
              <div className="flex shrink-0 overflow-hidden rounded-md border border-[#0f172a]">
                {PREVIEW_VIEWPORTS.map((viewport, index) => (
                  <button
                    key={viewport.id}
                    type="button"
                    className={`px-2.5 py-1 text-xs transition sm:px-3 ${
                      index > 0 ? "border-l border-[#0f172a]/20" : ""
                    } ${
                      reviewPreviewMode === viewport.id
                        ? "bg-[#0f172a] font-medium text-white"
                        : "bg-white text-[#475569] hover:bg-[#f8fafc]"
                    }`}
                    onClick={() => setReviewPreviewMode(viewport.id)}
                  >
                    {viewport.label}
                  </button>
                ))}
              </div>
              <div className="min-w-0 flex-1 overflow-x-auto">
                <div className="flex w-max items-center gap-1">
                  {editConfig.sections.map((section) => {
                    const active = section.id === selectedSectionId;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() =>
                          setSelectedSectionId((current) =>
                            current === section.id ? null : section.id,
                          )
                        }
                        className={`shrink-0 rounded-md px-2.5 py-1 text-xs transition ${
                          active
                            ? "bg-[#f0fdfa] font-medium text-[#0f766e]"
                            : "text-[#64748b] hover:text-[#0f172a]"
                        }`}
                      >
                        {sectionDisplayName(section)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-1.5">
                {site ? (
                  <Link
                    href={`/owner/sites/${site.slug}/preview`}
                    className="rounded-md border border-[#e2e8f0] px-2.5 py-1 text-xs text-[#475569] hover:border-[#cbd5e1]"
                  >
                    Full preview
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => void onPublish()}
                  disabled={
                    !site ||
                    publishing ||
                    visualQaRunning ||
                    site.status === "published"
                  }
                  className="rounded-md bg-[#0f172a] px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
                >
                  {!site
                    ? "Publish"
                    : site.status === "published"
                      ? "Published"
                      : visualQaRunning
                        ? "AI reviewing…"
                        : publishing
                          ? "Publishing…"
                          : editConfig.theme.visualQaPassed
                            ? "Publish"
                            : "Review & publish"}
                </button>
              </div>
            </div>
            {visualQaRunning ? (
              <p className="border-t border-[#99f6e4] bg-[#f0fdfa] px-3 py-2 text-xs text-[#0f766e] sm:px-4">
                Capturing the same preview iframe for AI visual QA…
              </p>
            ) : null}
            {error ? (
              <p className="border-t border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c] sm:px-4">
                {friendlyOwnerMessage(error)}
              </p>
            ) : null}
            {status ? (
              <p className="border-t border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-xs text-[#334155] sm:px-4">
                {status}
              </p>
            ) : null}
          </header>

          <div className="flex min-h-0 flex-1">
            <div
              ref={previewRootRef}
              id="site-visual-qa-root"
              className={`min-h-0 min-w-0 flex-1 overflow-hidden ${
                reviewPreviewMode === "mobile" ? "bg-[#0f172a]" : "bg-[#e8edf2]"
              }`}
            >
              <DeviceSitePreview
                config={displayConfig ?? editConfig}
                mediaById={assets}
                device={reviewPreviewMode}
                scrollSectionId={selectedSectionId}
                showDeviceChrome={reviewPreviewMode === "mobile"}
              />
            </div>

            {selectedSectionId &&
            editConfig.sections.find((s) => s.id === selectedSectionId) ? (
              <aside className="z-50 flex w-full max-w-md shrink-0 flex-col border-l border-[#e2e8f0] bg-white max-md:fixed max-md:inset-y-0 max-md:right-0 max-md:shadow-2xl">
                <SectionEditor
                  key={selectedSectionId}
                  section={
                    editConfig.sections.find(
                      (s) => s.id === selectedSectionId,
                    )!
                  }
                  mediaById={assets}
                  previewDevice={reviewPreviewMode}
                  templateId={
                    editConfig.theme.templateId ?? activeTemplate.id
                  }
                  themeColors={{
                    primary: editConfig.theme.primaryColor,
                    secondary: editConfig.theme.secondaryColor ?? "#F4EFE7",
                    accent: editConfig.theme.accentColor,
                  }}
                  presentSections={editConfig.sections}
                  saving={savingSection}
                  onCancel={() => setSelectedSectionId(null)}
                  onDraftChange={(nextSection) => {
                    try {
                      setEditConfig(
                        replaceSectionInConfig(editConfig, nextSection),
                      );
                    } catch {
                      // ignore
                    }
                  }}
                  onSave={onSaveSection}
                />
              </aside>
            ) : null}
          </div>
        </div>
      ) : null}
    </main>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="owner-label">
      {label}
      <div className="mt-2">{children}</div>
      {hint ? <span className="mt-1 block text-xs text-[#64748b]">{hint}</span> : null}
    </label>
  );
}

