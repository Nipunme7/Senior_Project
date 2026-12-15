/**
 * Thin client for the trusted FastAPI backend.
 * Owner mutations send the Supabase access token as Bearer auth.
 */

import type { WebsiteConfig } from "@/lib/types/website-config";

export interface GenerateMediaItem {
  id: string;
  description?: string | null;
  kind?: string | null;
}

export interface GenerateContactInfo {
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  hours?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  tiktok?: string | null;
  youtube?: string | null;
}

export interface GenerateSiteInput {
  businessName: string;
  businessType?: string;
  description?: string;
  services?: string[];
  contact?: GenerateContactInfo;
  style?: string;
  templateId?: string;
  inspirationHint?: string;
  sections?: string[];
  media?: GenerateMediaItem[];
  slug?: string;
  persist?: boolean;
}

export interface GenerateSiteResult {
  config: WebsiteConfig;
  sectionCount: number;
  sectionTypes: string[];
  site: {
    id: string;
    ownerId: string;
    businessName: string;
    slug: string;
    status: "draft" | "published";
    style: string | null;
  } | null;
}

export class BackendApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BackendApiError";
    this.status = status;
  }
}

export function getBackendBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    throw new BackendApiError(
      "NEXT_PUBLIC_API_URL is not set. Add it to frontend/.env (e.g. http://localhost:8000).",
      503,
    );
  }
  return raw.replace(/\/$/, "");
}

export async function generateSiteConfig(
  accessToken: string,
  input: GenerateSiteInput,
): Promise<GenerateSiteResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/generate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      description: input.description ?? null,
      services: input.services ?? null,
      contact: input.contact ?? null,
      style: input.style ?? null,
      templateId: input.templateId ?? null,
      inspirationHint: input.inspirationHint ?? null,
      sections: input.sections ?? null,
      media: input.media ?? null,
      slug: input.slug ?? null,
      persist: input.persist ?? false,
    }),
  });

  if (!response.ok) {
    let detail = `Generate failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (body.detail != null) {
        detail = JSON.stringify(body.detail);
      }
    } catch {
      // keep default detail
    }
    throw new BackendApiError(detail, response.status);
  }

  return (await response.json()) as GenerateSiteResult;
}

export interface ValidateSiteResult {
  valid: boolean;
  config: WebsiteConfig;
  sectionCount: number;
  sectionTypes: string[];
}

/** Validate WebsiteConfig through FastAPI before persisting edits. */
export async function validateSiteConfig(
  config: WebsiteConfig,
): Promise<ValidateSiteResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ config }),
  });

  if (!response.ok) {
    let detail = `Validation failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (body.detail != null) {
        detail = JSON.stringify(body.detail);
      }
    } catch {
      // keep default
    }
    throw new BackendApiError(detail, response.status);
  }

  return (await response.json()) as ValidateSiteResult;
}

export interface VisualQaResult {
  config: WebsiteConfig;
  sectionCount: number;
  sectionTypes: string[];
  visualQaPassed: boolean;
}

/**
 * Send a rendered draft snapshot + config to FastAPI for Gemini visual QA.
 * Returns a validated fixed WebsiteConfig.
 */
export async function runVisualSiteQa(
  accessToken: string,
  input: {
    config: WebsiteConfig;
    imageDataUrl: string;
    allowedMediaIds?: string[];
  },
): Promise<VisualQaResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/visual-qa`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      config: input.config,
      imageDataUrl: input.imageDataUrl,
      allowedMediaIds: input.allowedMediaIds ?? null,
    }),
  });

  if (!response.ok) {
    let detail = `Visual QA failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (body.detail != null) {
        detail = JSON.stringify(body.detail);
      }
    } catch {
      // keep default
    }
    throw new BackendApiError(detail, response.status);
  }

  return (await response.json()) as VisualQaResult;
}

export interface RecommendColorsInput {
  businessName: string;
  businessType?: string;
  description?: string;
  style?: string;
  templateId?: string;
  /** Wizard look hint (luxury / minimal / etc.) so colors match the site theme. */
  styleHint?: string;
  /** Compressed data:image/...;base64,... photos for Gemini to study. */
  imageDataUrls?: string[];
}

export interface RecommendColorsResult {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  label: string;
  rationale: string;
  imageCount: number;
}

/**
 * Ask Gemini for background / ink / accent colors, grounded in owner photos when provided.
 */
export interface EnhanceImageInput {
  imageDataUrl: string;
  businessName: string;
  businessType?: string;
  roleHint?: string;
}

export interface EnhanceImageResult {
  mimeType: string;
  imageDataUrl: string;
}

/**
 * Polish an owner photo with Gemini image models (story prototype).
 */
export async function enhanceOwnerImage(
  accessToken: string,
  input: EnhanceImageInput,
): Promise<EnhanceImageResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/enhance-image`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      imageDataUrl: input.imageDataUrl,
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      roleHint: input.roleHint ?? null,
    }),
  });

  if (!response.ok) {
    let detail = `Image enhance failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (body.detail != null) {
        detail = JSON.stringify(body.detail);
      }
    } catch {
      // keep default
    }
    throw new BackendApiError(detail, response.status);
  }

  return (await response.json()) as EnhanceImageResult;
}

export interface RecommendFocalInput {
  imageDataUrl: string;
  businessName: string;
  businessType?: string;
  sectionType?: string;
  roleHint?: string;
}

export interface RecommendFocalResult {
  imagePosition: "top" | "center" | "bottom";
  rationale: string;
}

/**
 * Ask Gemini which object-position keeps the subject visible on a tall phone crop.
 * Does not rewrite the photo — only returns imagePosition.
 */
export interface StudioCoachStepDto {
  sectionType: string;
  title: string;
  action: "edit" | "add";
  goal: string;
  needs: string[];
  referenceHint?: string;
}

export interface StudioCoachInput {
  businessName: string;
  businessType?: string;
  description?: string;
  services?: string[];
  inspirationTitle?: string;
  inspirationHint?: string;
  referenceRationale?: string;
  referenceImageDataUrl?: string;
  presentTypes?: string[];
  preferAi?: boolean;
}

export interface StudioCoachResult {
  summary: string;
  steps: StudioCoachStepDto[];
  source: string;
}

/** Step-by-step studio coaching plan (advice only — no content fill). */
export async function fetchStudioCoachPlan(
  accessToken: string,
  input: StudioCoachInput,
): Promise<StudioCoachResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/studio-coach`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      description: input.description ?? null,
      services: input.services ?? null,
      inspirationTitle: input.inspirationTitle ?? null,
      inspirationHint: input.inspirationHint ?? null,
      referenceRationale: input.referenceRationale ?? null,
      referenceImageDataUrl: input.referenceImageDataUrl ?? null,
      presentTypes: input.presentTypes ?? null,
      preferAi: input.preferAi ?? true,
    }),
  });
  if (!response.ok) {
    throw new BackendApiError(
      await readBackendError(
        response,
        `Studio coach failed (${response.status})`,
      ),
      response.status,
    );
  }
  return (await response.json()) as StudioCoachResult;
}

export async function recommendPhoneFocus(
  accessToken: string,
  input: RecommendFocalInput,
): Promise<RecommendFocalResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/recommend-focal`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      imageDataUrl: input.imageDataUrl,
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      sectionType: input.sectionType ?? null,
      roleHint: input.roleHint ?? null,
    }),
  });

  if (!response.ok) {
    let detail = `Phone focus failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (body.detail != null) {
        detail = JSON.stringify(body.detail);
      }
    } catch {
      // keep default
    }
    throw new BackendApiError(detail, response.status);
  }

  return (await response.json()) as RecommendFocalResult;
}

export async function recommendThemeColors(
  accessToken: string,
  input: RecommendColorsInput,
): Promise<RecommendColorsResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/recommend-colors`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      description: input.description ?? null,
      style: input.style ?? null,
      templateId: input.templateId ?? null,
      styleHint: input.styleHint ?? null,
      imageDataUrls: input.imageDataUrls ?? null,
    }),
  });

  if (!response.ok) {
    let detail = `Color recommendation failed (${response.status})`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") {
        detail = body.detail;
      } else if (body.detail != null) {
        detail = JSON.stringify(body.detail);
      }
    } catch {
      // keep default
    }
    throw new BackendApiError(detail, response.status);
  }

  return (await response.json()) as RecommendColorsResult;
}

export interface NavHint {
  label: string;
  mode: "scroll" | "external";
  target: string;
}

export interface RecommendFromReferenceInput {
  businessName?: string;
  businessType?: string;
  categoryHint?: string;
  style?: string;
  templateId?: string;
  imageDataUrl?: string;
}

export interface RecommendFromReferenceResult {
  templateId: string;
  style: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  suggestedSections: string[];
  navHints: NavHint[];
  rationale: string;
}

async function readBackendError(
  response: Response,
  fallback: string,
): Promise<string> {
  let detail = fallback;
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") {
      detail = body.detail;
    } else if (body.detail != null) {
      detail = JSON.stringify(body.detail);
    }
  } catch {
    // keep default
  }
  return detail;
}

/** Recommend recipe + palette from curated style and/or inspiration screenshot. */
export interface SectionTipsInput {
  sectionType: string;
  sectionTitle?: string;
  businessName?: string;
  businessType?: string;
  templateId?: string;
  variant?: string;
  previewDevice?: string;
  photoCount?: number;
  videoCount?: number;
  allowedVariants?: string[];
  presentSectionTypes?: string[];
  editorState?: Record<string, string>;
  referenceImageDataUrl?: string | null;
  sectionImageDataUrl?: string | null;
}

export interface SectionTipsResult {
  tips: string[];
}

/** Advice-only tips for the open studio section (Gemini). */
export async function fetchSectionTips(
  accessToken: string,
  input: SectionTipsInput,
): Promise<SectionTipsResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/section-tips`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sectionType: input.sectionType,
      sectionTitle: input.sectionTitle ?? null,
      businessName: input.businessName ?? null,
      businessType: input.businessType ?? null,
      templateId: input.templateId ?? null,
      variant: input.variant ?? null,
      previewDevice: input.previewDevice ?? null,
      photoCount: input.photoCount ?? 0,
      videoCount: input.videoCount ?? 0,
      allowedVariants: input.allowedVariants ?? null,
      presentSectionTypes: input.presentSectionTypes ?? null,
      editorState: input.editorState ?? null,
      referenceImageDataUrl: input.referenceImageDataUrl ?? null,
      sectionImageDataUrl: input.sectionImageDataUrl ?? null,
    }),
  });
  if (!response.ok) {
    throw new BackendApiError(
      await readBackendError(
        response,
        `Section tips failed (${response.status})`,
      ),
      response.status,
    );
  }
  return (await response.json()) as SectionTipsResult;
}

export async function recommendFromReference(
  accessToken: string,
  input: RecommendFromReferenceInput,
): Promise<RecommendFromReferenceResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/recommend-from-reference`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      businessName: input.businessName ?? null,
      businessType: input.businessType ?? null,
      categoryHint: input.categoryHint ?? null,
      style: input.style ?? null,
      templateId: input.templateId ?? null,
      imageDataUrl: input.imageDataUrl ?? null,
    }),
  });
  if (!response.ok) {
    throw new BackendApiError(
      await readBackendError(
        response,
        `Reference recommend failed (${response.status})`,
      ),
      response.status,
    );
  }
  return (await response.json()) as RecommendFromReferenceResult;
}

export interface DraftSkeletonInput {
  businessName: string;
  businessType?: string;
  services?: string[];
  contact?: GenerateContactInfo;
  style?: string;
  templateId?: string;
  sections?: string[];
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  imageCount?: number;
  videoCount?: number;
  navbarVariant?: string;
  navbarLinks?: { label: string; href: string }[];
  navbarCtaLabel?: string;
  navbarCtaHref?: string;
}

export interface DraftSkeletonResult {
  config: WebsiteConfig;
  sectionCount: number;
  sectionTypes: string[];
}

export async function createDraftSkeleton(
  accessToken: string,
  input: DraftSkeletonInput,
): Promise<DraftSkeletonResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/draft-skeleton`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      services: input.services ?? null,
      contact: input.contact ?? null,
      style: input.style ?? null,
      templateId: input.templateId ?? null,
      sections: input.sections ?? null,
      primaryColor: input.primaryColor ?? null,
      secondaryColor: input.secondaryColor ?? null,
      accentColor: input.accentColor ?? null,
      imageCount: input.imageCount ?? 0,
      videoCount: input.videoCount ?? 0,
      navbarVariant: input.navbarVariant ?? null,
      navbarLinks: input.navbarLinks ?? null,
      navbarCtaLabel: input.navbarCtaLabel ?? null,
      navbarCtaHref: input.navbarCtaHref ?? null,
    }),
  });
  if (!response.ok) {
    throw new BackendApiError(
      await readBackendError(
        response,
        `Draft skeleton failed (${response.status})`,
      ),
      response.status,
    );
  }
  return (await response.json()) as DraftSkeletonResult;
}

export interface RegenerateSectionInput {
  config: WebsiteConfig;
  sectionId: string;
  businessName: string;
  businessType?: string;
  description?: string;
  services?: string[];
  contact?: GenerateContactInfo;
  media?: GenerateMediaItem[];
  inspirationHint?: string;
}

export interface RegenerateSectionResult {
  config: WebsiteConfig;
  sectionId: string;
  sectionCount: number;
  sectionTypes: string[];
}

export async function regenerateSiteSection(
  accessToken: string,
  input: RegenerateSectionInput,
): Promise<RegenerateSectionResult> {
  const baseUrl = getBackendBaseUrl();
  const response = await fetch(`${baseUrl}/v1/sites/regenerate-section`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      config: input.config,
      sectionId: input.sectionId,
      businessName: input.businessName,
      businessType: input.businessType ?? null,
      description: input.description ?? null,
      services: input.services ?? null,
      contact: input.contact ?? null,
      media: input.media ?? null,
      inspirationHint: input.inspirationHint ?? null,
    }),
  });
  if (!response.ok) {
    throw new BackendApiError(
      await readBackendError(
        response,
        `Section regenerate failed (${response.status})`,
      ),
      response.status,
    );
  }
  return (await response.json()) as RegenerateSectionResult;
}

