"""API request and response models."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from schemas.website_config import WebsiteConfig


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "fastapi-backend"


class ValidateSiteRequest(BaseModel):
    config: WebsiteConfig


class ValidateSiteResponse(BaseModel):
    valid: bool = True
    config: WebsiteConfig
    sectionCount: int
    sectionTypes: list[str]


class CreateSiteRequest(BaseModel):
    businessName: str = Field(min_length=1)
    slug: str = Field(min_length=1, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    style: str | None = None
    config: WebsiteConfig | None = None


class SiteSummary(BaseModel):
    id: str
    ownerId: str
    businessName: str
    slug: str
    status: Literal["draft", "published"]
    style: str | None = None


class CreateSiteResponse(BaseModel):
    site: SiteSummary
    config: WebsiteConfig


class PublicSiteResponse(BaseModel):
    slug: str
    businessName: str
    status: Literal["published"]
    config: WebsiteConfig


class AuthUser(BaseModel):
    id: str
    email: str | None = None


class GenerateMediaItem(BaseModel):
    id: str = Field(min_length=1)
    description: str | None = None
    kind: str | None = None


class GenerateContactInfo(BaseModel):
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    hours: str | None = None
    instagram: str | None = None
    facebook: str | None = None
    twitter: str | None = None
    linkedin: str | None = None
    tiktok: str | None = None
    youtube: str | None = None


class GenerateSiteRequest(BaseModel):
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    description: str | None = None
    services: list[str] | None = None
    contact: GenerateContactInfo | None = None
    style: str | None = None
    templateId: str | None = None
    inspirationHint: str | None = None
    sections: list[str] | None = None
    media: list[GenerateMediaItem] | None = None
    slug: str | None = Field(
        default=None,
        pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
    )
    persist: bool = False


class GenerateSiteResponse(BaseModel):
    config: WebsiteConfig
    sectionCount: int
    sectionTypes: list[str]
    site: SiteSummary | None = None


class VisualQaRequest(BaseModel):
    config: WebsiteConfig
    # data:image/...;base64,... screenshot of the rendered draft
    imageDataUrl: str = Field(min_length=32)
    allowedMediaIds: list[str] | None = None


class VisualQaResponse(BaseModel):
    config: WebsiteConfig
    sectionCount: int
    sectionTypes: list[str]
    visualQaPassed: bool = True


class RecommendColorsRequest(BaseModel):
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    description: str | None = None
    style: str | None = None
    templateId: str | None = None
    # Owner look hint from the wizard (e.g. luxury / minimal inspiration copy).
    styleHint: str | None = None
    # Optional owner photos as data:image/...;base64,... (Gemini studies these).
    imageDataUrls: list[str] | None = None


class RecommendColorsResponse(BaseModel):
    primaryColor: str
    secondaryColor: str
    accentColor: str
    label: str
    rationale: str = ""
    imageCount: int = 0


class EnhanceImageRequest(BaseModel):
    imageDataUrl: str = Field(min_length=32)
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    roleHint: str | None = None


class EnhanceImageResponse(BaseModel):
    mimeType: str
    imageDataUrl: str


class PhoneImageRequest(BaseModel):
    imageDataUrl: str = Field(min_length=32)


class PhoneImageResponse(BaseModel):
    mimeType: str
    imageDataUrl: str


class RecommendFocalRequest(BaseModel):
    """Recommend object-position for a phone cover crop of one photo."""

    imageDataUrl: str = Field(min_length=32)
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    sectionType: str | None = None
    roleHint: str | None = None


class RecommendFocalResponse(BaseModel):
    imagePosition: Literal["top", "center", "bottom"]
    rationale: str = ""


class NavHint(BaseModel):
    label: str = Field(min_length=1)
    mode: Literal["scroll", "external"] = "scroll"
    target: str = Field(min_length=1)


class RecommendFromReferenceRequest(BaseModel):
    """Curated style pick and/or inspiration screenshot for recipe recommendation."""

    businessName: str | None = None
    businessType: str | None = None
    categoryHint: str | None = None
    style: str | None = None
    templateId: str | None = None
    # Optional screenshot as data:image/...;base64,...
    imageDataUrl: str | None = None


class RecommendFromReferenceResponse(BaseModel):
    templateId: str
    style: str
    primaryColor: str
    secondaryColor: str
    accentColor: str
    suggestedSections: list[str]
    navHints: list[NavHint]
    rationale: str = ""


class NavbarLinkInput(BaseModel):
    label: str = Field(min_length=1)
    href: str = Field(min_length=1)


class DraftSkeletonRequest(BaseModel):
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    description: str | None = None
    services: list[str] | None = None
    contact: GenerateContactInfo | None = None
    style: str | None = None
    templateId: str | None = None
    sections: list[str] | None = None
    primaryColor: str | None = None
    secondaryColor: str | None = None
    accentColor: str | None = None
    imageCount: int = 0
    videoCount: int = 0
    navbarVariant: str | None = None
    navbarLinks: list[NavbarLinkInput] | None = None
    navbarCtaLabel: str | None = None
    navbarCtaHref: str | None = None


class DraftSkeletonResponse(BaseModel):
    config: WebsiteConfig
    sectionCount: int
    sectionTypes: list[str]


class RegenerateSectionRequest(BaseModel):
    config: WebsiteConfig
    sectionId: str = Field(min_length=1)
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    description: str | None = None
    services: list[str] | None = None
    contact: GenerateContactInfo | None = None
    media: list[GenerateMediaItem] | None = None
    inspirationHint: str | None = None


class RegenerateSectionResponse(BaseModel):
    config: WebsiteConfig
    sectionId: str
    sectionCount: int
    sectionTypes: list[str]


class StudioCoachRequest(BaseModel):
    businessName: str = Field(min_length=1)
    businessType: str | None = None
    description: str | None = None
    services: list[str] | None = None
    inspirationTitle: str | None = None
    inspirationHint: str | None = None
    referenceRationale: str | None = None
    referenceImageDataUrl: str | None = None
    presentTypes: list[str] | None = None
    preferAi: bool = True


class StudioCoachStep(BaseModel):
    sectionType: str
    title: str
    action: Literal["edit", "add"]
    goal: str
    needs: list[str] = []
    referenceHint: str = ""


class StudioCoachResponse(BaseModel):
    summary: str
    steps: list[StudioCoachStep]
    source: str = "deterministic"


class SectionTipsRequest(BaseModel):
    """Advice-only tips for the open studio section."""

    sectionType: str = Field(min_length=1)
    sectionTitle: str | None = None
    businessName: str | None = None
    businessType: str | None = None
    templateId: str | None = None
    variant: str | None = None
    previewDevice: str | None = None
    photoCount: int = 0
    videoCount: int = 0
    allowedVariants: list[str] | None = None
    presentSectionTypes: list[str] | None = None
    editorState: dict[str, str] | None = None
    # Owner inspiration screenshot (data:image/...;base64,...)
    referenceImageDataUrl: str | None = None
    # Snapshot of the current rendered section
    sectionImageDataUrl: str | None = None


class SectionTipsResponse(BaseModel):
    tips: list[str]
