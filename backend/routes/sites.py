import logging

from fastapi import APIRouter, Depends, HTTPException, status

from ai.gemini_client import GeminiError
from schemas.api import (
    CreateSiteRequest,
    CreateSiteResponse,
    DraftSkeletonRequest,
    DraftSkeletonResponse,
    EnhanceImageRequest,
    EnhanceImageResponse,
    PhoneImageRequest,
    PhoneImageResponse,
    GenerateSiteRequest,
    GenerateSiteResponse,
    PublicSiteResponse,
    RecommendColorsRequest,
    RecommendColorsResponse,
    RecommendFocalRequest,
    RecommendFocalResponse,
    RecommendFromReferenceRequest,
    RecommendFromReferenceResponse,
    SectionTipsRequest,
    SectionTipsResponse,
    RegenerateSectionRequest,
    RegenerateSectionResponse,
    SiteSummary,
    StudioCoachRequest,
    StudioCoachResponse,
    ValidateSiteRequest,
    ValidateSiteResponse,
    VisualQaRequest,
    VisualQaResponse,
)
from ai.image_enhance import enhance_owner_photo
from ai.phone_image import generate_phone_photo
from schemas.website_config import WebsiteConfig
from services.auth import AuthenticatedUser, get_current_user
from services.color_recommend import recommend_theme_colors
from services.draft_skeleton import build_draft_skeleton
from services.focal_recommend import recommend_phone_focus
from services.generation import generate_validated_website_config
from services.reference_recommend import (
    recommend_from_curated_style,
    recommend_from_reference,
)
from services.section_regenerate import regenerate_section
from services.section_tips import recommend_section_tips
from services.settings import Settings, get_settings
from services.studio_coach import build_studio_coach_plan
from services.sites import create_draft_site, get_published_site_by_slug
from services.validation import ValidationError, summarize_config, validate_website_config
from services.visual_qa import run_visual_qa

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/v1/sites", tags=["sites"])


@router.post("/validate", response_model=ValidateSiteResponse)
def validate_site(body: ValidateSiteRequest) -> ValidateSiteResponse:
    """Validate a WebsiteConfig against schema and catalog rules. Does not persist."""
    try:
        config = validate_website_config(body.config)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    summary = summarize_config(config)
    return ValidateSiteResponse(
        valid=True,
        config=config,
        sectionCount=summary["sectionCount"],
        sectionTypes=summary["sectionTypes"],
    )


@router.post("/visual-qa", response_model=VisualQaResponse)
async def visual_qa_site(
    body: VisualQaRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> VisualQaResponse:
    """
    Review a rendered draft screenshot with Gemini and return a fixed WebsiteConfig.
    Owner-authenticated. Output is validated before return.
    """
    _ = user
    allowed = set(body.allowedMediaIds or [])
    try:
        config = run_visual_qa(
            settings=settings,
            config=body.config,
            image_data_url=body.imageDataUrl,
            allowed_media_ids=allowed or None,
        )
    except GeminiError as exc:
        logger.warning("Visual QA Gemini failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        logger.warning("Visual QA validation failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    summary = summarize_config(config)
    return VisualQaResponse(
        config=config,
        sectionCount=summary["sectionCount"],
        sectionTypes=summary["sectionTypes"],
        visualQaPassed=True,
    )


@router.post("/studio-coach", response_model=StudioCoachResponse)
async def studio_coach(
    body: StudioCoachRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> StudioCoachResponse:
    """
    Step-by-step studio coaching plan from brief + reference cues.
    Advice only — never returns WebsiteConfig content or media fills.
    """
    _ = user
    result = build_studio_coach_plan(
        settings=settings,
        business_name=body.businessName.strip(),
        business_type=body.businessType,
        description=body.description,
        services=body.services,
        inspiration_title=body.inspirationTitle,
        inspiration_hint=body.inspirationHint,
        reference_rationale=body.referenceRationale,
        reference_image_data_url=body.referenceImageDataUrl,
        present_types=body.presentTypes,
        prefer_ai=body.preferAi,
    )
    return StudioCoachResponse(**result)


@router.post("/recommend-colors", response_model=RecommendColorsResponse)
async def recommend_colors(
    body: RecommendColorsRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> RecommendColorsResponse:
    """
    Ask Gemini for background / ink / accent colors.
    When imageDataUrls are provided, Gemini studies those photos first.
    """
    _ = user  # auth required; recommendation is owner-scoped
    try:
        result = recommend_theme_colors(
            settings=settings,
            business_name=body.businessName.strip(),
            business_type=body.businessType,
            description=body.description,
            style=body.style,
            template_id=body.templateId,
            style_hint=body.styleHint,
            image_data_urls=body.imageDataUrls,
        )
    except GeminiError as exc:
        logger.warning("Gemini color recommend failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return RecommendColorsResponse(**result)


@router.post("/recommend-from-reference", response_model=RecommendFromReferenceResponse)
async def recommend_from_reference_route(
    body: RecommendFromReferenceRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> RecommendFromReferenceResponse:
    """
    Recommend an approved recipe from a curated style and/or inspiration screenshot.
    Never returns HTML/CSS/JSX — only templateId, colors, and nav hints.
    """
    _ = user
    try:
        if body.imageDataUrl and body.imageDataUrl.strip():
            result = recommend_from_reference(
                settings=settings,
                image_data_url=body.imageDataUrl.strip(),
                business_name=body.businessName,
                business_type=body.businessType,
                category_hint=body.categoryHint,
            )
        else:
            if not body.style and not body.templateId:
                raise ValidationError(
                    "Provide style/templateId or an inspiration imageDataUrl."
                )
            result = recommend_from_curated_style(
                style=body.style or "modern",
                template_id=body.templateId,
            )
    except GeminiError as exc:
        logger.warning("Reference recommend Gemini failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return RecommendFromReferenceResponse(**result)


@router.post("/draft-skeleton", response_model=DraftSkeletonResponse)
async def draft_skeleton_route(
    body: DraftSkeletonRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> DraftSkeletonResponse:
    """Assemble a locked recipe skeleton with navbar scroll/external decisions."""
    _ = user
    _ = settings
    contact = body.contact.model_dump() if body.contact else None
    links = (
        [item.model_dump() for item in body.navbarLinks]
        if body.navbarLinks is not None
        else None
    )
    try:
        config = build_draft_skeleton(
            business_name=body.businessName.strip(),
            business_type=body.businessType,
            style=body.style,
            template_id=body.templateId,
            services=body.services,
            contact=contact,
            selected_sections=body.sections,
            image_count=body.imageCount,
            video_count=body.videoCount,
            primary_color=body.primaryColor,
            secondary_color=body.secondaryColor,
            accent_color=body.accentColor,
            navbar_variant=body.navbarVariant,
            navbar_links=links,
            navbar_cta_label=body.navbarCtaLabel,
            navbar_cta_href=body.navbarCtaHref,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    summary = summarize_config(config)
    return DraftSkeletonResponse(
        config=config,
        sectionCount=summary["sectionCount"],
        sectionTypes=summary["sectionTypes"],
    )


@router.post("/regenerate-section", response_model=RegenerateSectionResponse)
async def regenerate_section_route(
    body: RegenerateSectionRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> RegenerateSectionResponse:
    """Regenerate a single section's content/media; leave other sections alone."""
    _ = user
    contact = body.contact.model_dump() if body.contact else None
    media = [item.model_dump() for item in body.media] if body.media else None
    try:
        config = regenerate_section(
            settings=settings,
            config=body.config,
            section_id=body.sectionId.strip(),
            business_name=body.businessName.strip(),
            business_type=body.businessType,
            description=body.description,
            services=body.services,
            contact=contact,
            media=media,
            inspiration_hint=body.inspirationHint,
        )
    except GeminiError as exc:
        logger.warning("Section regenerate Gemini failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    summary = summarize_config(config)
    return RegenerateSectionResponse(
        config=config,
        sectionId=body.sectionId.strip(),
        sectionCount=summary["sectionCount"],
        sectionTypes=summary["sectionTypes"],
    )


@router.post("/enhance-image", response_model=EnhanceImageResponse)
async def enhance_image(
    body: EnhanceImageRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> EnhanceImageResponse:
    """
    Polish an owner photo with Gemini image models for the story-site prototype.
    Returns a new data URL — caller uploads it as site media.
    """
    _ = user
    try:
        result = enhance_owner_photo(
            settings=settings,
            image_data_url=body.imageDataUrl,
            business_name=body.businessName.strip(),
            business_type=body.businessType,
            role_hint=body.roleHint,
        )
    except GeminiError as exc:
        logger.warning("Gemini image enhance failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return EnhanceImageResponse(**result)


@router.post("/phone-image", response_model=PhoneImageResponse)
async def phone_image(
    body: PhoneImageRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> PhoneImageResponse:
    """
    Recrop an owner photo to a 9:16 phone frame. Returns a data URL to upload.
    """
    _ = user
    try:
        result = generate_phone_photo(
            settings=settings,
            image_data_url=body.imageDataUrl,
        )
    except GeminiError as exc:
        logger.warning("Gemini phone image failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return PhoneImageResponse(**result)


@router.post("/recommend-focal", response_model=RecommendFocalResponse)
async def recommend_focal(
    body: RecommendFocalRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> RecommendFocalResponse:
    """
    Recommend imagePosition (top/center/bottom) for a tall phone cover crop.
    Does not rewrite pixels — only returns a structured focus value.
    """
    _ = user
    try:
        result = recommend_phone_focus(
            settings=settings,
            image_data_url=body.imageDataUrl,
            business_name=body.businessName.strip(),
            business_type=body.businessType,
            section_type=body.sectionType,
            role_hint=body.roleHint,
        )
    except GeminiError as exc:
        logger.warning("Gemini focal recommend failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return RecommendFocalResponse(**result)


@router.post("/section-tips", response_model=SectionTipsResponse)
async def section_tips(
    body: SectionTipsRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> SectionTipsResponse:
    """
    Short tips for the open studio section.
    Uses the inspiration screenshot and/or a snapshot of the current section.
    Advice only — never returns WebsiteConfig or media fills.
    """
    _ = user
    try:
        result = recommend_section_tips(
            settings=settings,
            section_type=body.sectionType.strip(),
            section_title=body.sectionTitle,
            business_name=body.businessName,
            business_type=body.businessType,
            template_id=body.templateId,
            variant=body.variant,
            preview_device=body.previewDevice,
            photo_count=body.photoCount,
            video_count=body.videoCount,
            allowed_variants=body.allowedVariants,
            present_section_types=body.presentSectionTypes,
            editor_state=body.editorState,
            reference_image_data_url=body.referenceImageDataUrl,
            section_image_data_url=body.sectionImageDataUrl,
        )
    except GeminiError as exc:
        logger.warning("Gemini section tips failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    return SectionTipsResponse(**result)


@router.post("/generate", response_model=GenerateSiteResponse)
async def generate_site(
    body: GenerateSiteRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> GenerateSiteResponse:
    """
    Generate a WebsiteConfig with Gemini for the authenticated owner.
    Output is validated before return. Set persist=true + slug to save a draft.
    """
    contact = body.contact.model_dump() if body.contact else None
    media = [item.model_dump() for item in body.media] if body.media else None

    try:
        config = generate_validated_website_config(
            settings=settings,
            business_name=body.businessName.strip(),
            business_type=body.businessType,
            description=body.description,
            services=body.services,
            contact=contact,
            style=body.style,
            template_id=body.templateId,
            media=media,
            sections=body.sections,
            inspiration_hint=body.inspirationHint,
        )
    except GeminiError as exc:
        logger.warning("Gemini generate failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValidationError as exc:
        logger.warning("Generate validation failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    summary = summarize_config(config)
    site_summary: SiteSummary | None = None

    if body.persist:
        if not body.slug:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="slug is required when persist=true",
            )
        try:
            row = await create_draft_site(
                settings=settings,
                owner_id=user.id,
                business_name=body.businessName.strip(),
                slug=body.slug.strip().lower(),
                style=body.style,
                config=config,
            )
        except ValidationError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc
        site_summary = SiteSummary(
            id=str(row["id"]),
            ownerId=str(row["owner_id"]),
            businessName=row["business_name"],
            slug=row["slug"],
            status=row["status"],
            style=row.get("style"),
        )

    return GenerateSiteResponse(
        config=config,
        sectionCount=summary["sectionCount"],
        sectionTypes=summary["sectionTypes"],
        site=site_summary,
    )


@router.post("", response_model=CreateSiteResponse, status_code=status.HTTP_201_CREATED)
async def create_site(
    body: CreateSiteRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> CreateSiteResponse:
    """
    Create a draft site for the authenticated owner.
    Requires Authorization: Bearer <supabase access token>.
    """
    try:
        row = await create_draft_site(
            settings=settings,
            owner_id=user.id,
            business_name=body.businessName.strip(),
            slug=body.slug.strip().lower(),
            style=body.style,
            config=body.config,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    config = WebsiteConfig.model_validate(row["site_config"])
    return CreateSiteResponse(
        site=SiteSummary(
            id=str(row["id"]),
            ownerId=str(row["owner_id"]),
            businessName=row["business_name"],
            slug=row["slug"],
            status=row["status"],
            style=row.get("style"),
        ),
        config=config,
    )


@router.get("/public/{slug}", response_model=PublicSiteResponse)
async def read_public_site(
    slug: str,
    settings: Settings = Depends(get_settings),
) -> PublicSiteResponse:
    """Return a published site config. Drafts are never exposed here."""
    row = await get_published_site_by_slug(settings=settings, slug=slug)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site not found")

    try:
        config = validate_website_config(WebsiteConfig.model_validate(row["site_config"]))
    except (ValidationError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Stored site_config is invalid: {exc}",
        ) from exc

    return PublicSiteResponse(
        slug=row["slug"],
        businessName=row["business_name"],
        status="published",
        config=config,
    )
