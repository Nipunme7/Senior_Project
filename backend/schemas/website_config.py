"""Pydantic WebsiteConfig contracts mirrored from the frontend TypeScript types."""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_validator


class ThemeConfig(BaseModel):
    style: Literal[
        "luxury",
        "minimal",
        "modern",
        "professional",
        "playful",
        "ai-choose",
    ]
    primaryColor: str
    secondaryColor: str = "#F4F1EA"
    accentColor: str
    templateId: str | None = None
    # Recipe version so registry updates do not silently redesign published sites.
    templateVersion: int | None = None
    # True after a successful visual QA pass against a site snapshot.
    visualQaPassed: bool | None = None


class SocialLinks(BaseModel):
    instagram: str | None = None
    facebook: str | None = None
    twitter: str | None = None
    linkedin: str | None = None
    tiktok: str | None = None
    youtube: str | None = None


class NavLink(BaseModel):
    label: str
    href: str


class NavbarProps(BaseModel):
    brandName: str | None = None
    links: list[NavLink] | None = None
    ctaLabel: str | None = None
    ctaHref: str | None = None
    # solid | frosted | clear — open hamburger panel on phones
    mobileMenuStyle: str | None = None
    # left | right
    brandSide: str | None = None
    # left | center | right — text link cluster
    linksAlign: str | None = None
    # 1–10 scale (or legacy sm|md|lg|xl) — gap between text buttons
    linkGap: str | float | int | None = None
    brandSize: float | int | None = None
    linkSize: float | int | None = None
    # Solid CTA (e.g. Visit) size scale 1–10
    ctaSize: float | int | None = None
    # 0–100 horizontal nudges (50 = default seat)
    brandOffsetX: float | int | None = None
    linksOffsetX: float | int | None = None
    ctaOffsetX: float | int | None = None
    # 1–10 vertical bar padding / height
    barHeight: float | int | None = None
    brandFont: str | None = None
    linkFont: str | None = None
    linkColor: str | None = None
    ctaColor: str | None = None
    ctaBackgroundColor: str | None = None


class ContentBlock(BaseModel):
    # paragraph | button — catalog pieces, never free HTML.
    kind: str = "paragraph"
    text: str | None = None
    href: str | None = None
    # solid | ghost
    style: str | None = None
    # left | center | right
    align: str | None = None
    size: float | int | None = None
    font: str | None = None
    color: str | None = None
    backgroundColor: str | None = None
    offsetX: float | int | None = None
    offsetY: float | int | None = None


class SectionTypographyMixin(BaseModel):
    # 0–100 continuous placement (preferred over textAlign)
    textOffsetX: float | int | None = None
    textOffsetY: float | int | None = None
    # 1–10 size scales
    headingSize: float | int | None = None
    subheadingSize: float | int | None = None
    # Catalog font ids (see frontend SITE_FONTS)
    headingFont: str | None = None
    subheadingFont: str | None = None
    # auto | ink | accent | primary | white | muted | #hex
    headingColor: str | None = None
    subheadingColor: str | None = None
    titleText: str | None = None
    titleSize: float | int | None = None
    titleFont: str | None = None
    titleColor: str | None = None
    bodySize: float | int | None = None
    imageSize: float | int | None = None
    imageOffsetX: float | int | None = None
    imageOffsetY: float | int | None = None
    # left | center | right — shared and per-line; independent of offsets
    textAlign: str | None = None
    titleAlign: str | None = None
    headingAlign: str | None = None
    subheadingAlign: str | None = None
    bodyAlign: str | None = None
    contentBlocks: list[ContentBlock] | None = None
    sectionHeight: float | int | None = None
    # Optional hrefs on named copy fields. Never raw HTML.
    textHrefs: dict[str, str] | None = None
    imageHref: str | None = None
    mediaHrefs: dict[str, str] | None = None
    # 1–60 chip size (type + padding). Same formula in studio and live.
    ctaSize: float | int | None = None
    secondaryCtaSize: float | int | None = None
    ctaColor: str | None = None
    ctaBackgroundColor: str | None = None
    secondaryCtaColor: str | None = None
    secondaryCtaBackgroundColor: str | None = None


class HeroProps(SectionTypographyMixin):
    headline: str
    subheadline: str | None = None
    eyebrow: str | None = None
    ctaLabel: str | None = None
    ctaHref: str | None = None
    # solid = filled; ghost = outline / see-through (owner choice for photo heroes).
    ctaStyle: str | None = None
    secondaryCtaLabel: str | None = None
    secondaryCtaHref: str | None = None
    secondaryCtaStyle: str | None = None
    # Legacy size tokens or 1–10 scale
    headlineSize: str | float | int | None = None
    # Legacy sans|serif|italic or catalog font id
    headlineStyle: str | None = None
    subheadlineStyle: str | None = None
    # none | sm | md | lg | xl — space from left/right edges
    sideInset: str | None = None
    # none | sm | md | lg | xl — space above/below the copy
    verticalInset: str | None = None
    # none | soft — bottom wash into page theme on full-bleed photos
    bottomFade: str | None = None
    # cover | contain
    imageFit: str | None = None
    # center | top | bottom
    imagePosition: str | None = None
    # none | light | medium | heavy — darkening over the photo
    mediaVeil: str | None = None


class AboutProps(SectionTypographyMixin):
    heading: str | None = None
    subheading: str | None = None
    body: str
    paragraphs: list[str] | None = None
    pullQuote: str | None = None
    principles: list[str] | None = None
    imageFit: str | None = None
    imagePosition: str | None = None
    mediaVeil: str | None = None


class ServiceItem(BaseModel):
    name: str
    description: str | None = None
    price: str | None = None


class ServicesProps(SectionTypographyMixin):
    heading: str | None = None
    subheading: str | None = None
    items: list[ServiceItem]
    imageFit: str | None = None
    imagePosition: str | None = None


class PricingItem(BaseModel):
    name: str
    price: str
    description: str | None = None
    features: list[str] | None = None


class PricingProps(SectionTypographyMixin):
    heading: str | None = None
    subheading: str | None = None
    items: list[PricingItem]


class GalleryProps(SectionTypographyMixin):
    heading: str | None = None
    subheading: str | None = None
    imageFit: str | None = None
    imagePosition: str | None = None


class TestimonialItem(BaseModel):
    quote: str
    name: str
    role: str | None = None


class TestimonialsProps(SectionTypographyMixin):
    heading: str | None = None
    subheading: str | None = None
    items: list[TestimonialItem]


class CtaProps(SectionTypographyMixin):
    heading: str
    subheading: str | None = None
    body: str | None = None
    ctaLabel: str | None = None
    ctaHref: str | None = None


class ContactProps(SectionTypographyMixin):
    heading: str | None = None
    subheading: str | None = None
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    hours: str | None = None
    mapEmbedUrl: str | None = None
    social: SocialLinks | None = None


class FooterProps(BaseModel):
    tagline: str | None = None
    copyright: str | None = None
    brandName: str | None = None
    links: list[NavLink] | None = None
    social: SocialLinks | None = None
    address: str | None = None
    phone: str | None = None
    email: str | None = None
    hours: str | None = None
    brandSize: float | int | None = None
    linkSize: float | int | None = None
    brandFont: str | None = None
    linkFont: str | None = None
    sectionHeight: float | int | None = None
    brandOffsetX: float | int | None = None
    brandOffsetY: float | int | None = None
    textOffsetX: float | int | None = None
    textOffsetY: float | int | None = None
    textHrefs: dict[str, str] | None = None


# Style, position, and copy keys an owner may override for PHONE ONLY (<768px).
# Keep in sync with PHONE_OVERRIDABLE_PROP_KEYS in
# frontend/lib/sites/mobile-overrides.ts.
PHONE_OVERRIDABLE_PROP_KEYS: frozenset[str] = frozenset(
    {
        "textOffsetX",
        "textOffsetY",
        "textAlign",
        "titleAlign",
        "headingAlign",
        "subheadingAlign",
        "bodyAlign",
        "headingSize",
        "subheadingSize",
        "headingFont",
        "subheadingFont",
        "headingColor",
        "subheadingColor",
        "titleSize",
        "titleFont",
        "titleColor",
        "bodySize",
        "imageSize",
        "imageOffsetX",
        "imageOffsetY",
        "sectionHeight",
        "imageFit",
        "imagePosition",
        "mediaVeil",
        "bottomFade",
        "sideInset",
        "verticalInset",
        "ctaStyle",
        "secondaryCtaStyle",
        "ctaSize",
        "secondaryCtaSize",
        "ctaColor",
        "ctaBackgroundColor",
        "secondaryCtaColor",
        "secondaryCtaBackgroundColor",
        "brandSize",
        "linkSize",
        "linkColor",
        "barHeight",
        "brandFont",
        "linkFont",
        "brandSide",
        "linksAlign",
        "linkGap",
        "brandOffsetX",
        "brandOffsetY",
        "heading",
        "subheading",
        "titleText",
        "body",
        "eyebrow",
        "headline",
        "subheadline",
        "ctaLabel",
        "secondaryCtaLabel",
        "ctaHref",
        "secondaryCtaHref",
        "tagline",
        "brandName",
        "copyright",
        "address",
        "phone",
        "email",
        "hours",
        "pullQuote",
        "caption",
        "kicker",
        "description",
        "quote",
        "name",
        "role",
        "location",
        "buttonLabel",
    }
)


_PHONE_BLOCK_OVERRIDE_KEYS = frozenset(
    {
        "size",
        "align",
        "font",
        "color",
        "backgroundColor",
        "offsetX",
        "offsetY",
        "kind",
        "text",
        "href",
        "style",
    }
)


def _sanitize_phone_content_blocks(value: object) -> list[dict[str, str | int | float]] | None:
    if not isinstance(value, list):
        return None
    rows: list[dict[str, str | int | float]] = []
    any_override = False
    for item in value:
        row: dict[str, str | int | float] = {}
        if isinstance(item, dict):
            for key, cell in item.items():
                if key not in _PHONE_BLOCK_OVERRIDE_KEYS:
                    continue
                if isinstance(cell, bool):
                    continue
                if isinstance(cell, (str, int, float)):
                    row[key] = cell
        rows.append(row)
        if row:
            any_override = True
    return rows if any_override else None


def _sanitize_phone_paragraphs(value: object) -> list[str] | None:
    if not isinstance(value, list):
        return None
    return [item[:2000] for item in value if isinstance(item, str)]


def _sanitize_phone_text_hrefs(value: object) -> dict[str, str] | None:
    if not isinstance(value, dict):
        return None
    cleaned: dict[str, str] = {}
    for raw_key, raw_val in value.items():
        if isinstance(raw_key, str) and isinstance(raw_val, str) and raw_key:
            cleaned[raw_key[:80]] = raw_val[:2000]
    return cleaned or None


def sanitize_mobile_props(value: object) -> dict[str, object] | None:
    """Keep only allowed phone overrides; None when nothing valid remains."""
    if not isinstance(value, dict):
        return None
    cleaned: dict[str, object] = {}
    for key, item in value.items():
        if key == "contentBlocks":
            blocks = _sanitize_phone_content_blocks(item)
            if blocks is not None:
                cleaned["contentBlocks"] = blocks
            continue
        if key == "paragraphs":
            paragraphs = _sanitize_phone_paragraphs(item)
            if paragraphs is not None:
                cleaned["paragraphs"] = paragraphs
            continue
        if key == "textHrefs":
            hrefs = _sanitize_phone_text_hrefs(item)
            if hrefs is not None:
                cleaned["textHrefs"] = hrefs
            continue
        if key not in PHONE_OVERRIDABLE_PROP_KEYS:
            continue
        if isinstance(item, bool) or isinstance(item, (str, int, float)):
            cleaned[key] = item
    return cleaned or None


class SectionBase(BaseModel):
    id: str = Field(min_length=1)
    # Owner-facing name (studio tabs / menu) — not the catalog type label.
    title: str | None = None
    # blank = simple free page; ready/omit = catalog template section.
    studioMode: Literal["blank", "ready"] | None = None
    mediaIds: list[str] | None = None
    # Optional phone-only media; omit to reuse mediaIds on mobile.
    mobileMediaIds: list[str] | None = None
    # Optional phone-only overrides merged over props below md.
    # Tablet/laptop/desktop always use props.
    mobileProps: dict[str, object] | None = None

    @field_validator("mobileProps", mode="before")
    @classmethod
    def mobile_props_allowed_keys(cls, value: object) -> dict[str, object] | None:
        return sanitize_mobile_props(value)

    @field_validator("id")
    @classmethod
    def id_must_be_nonempty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("section id must be non-empty")
        return cleaned

    @field_validator("title")
    @classmethod
    def title_trim(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class NavbarSectionConfig(SectionBase):
    type: Literal["navbar"]
    variant: Literal[
        "minimal-center",
        "split-logo",
        "floating-pill",
        "transparent-overlay",
    ]
    props: NavbarProps


class HeroSectionConfig(SectionBase):
    type: Literal["hero"]
    variant: Literal[
        "centered",
        "split-left",
        "split-right",
        "fullscreen-image",
        "video-background",
        "editorial-oversized",
        "editorial-offset",
        "luxury-centered",
        "photo-triptych",
        "typographic-only",
    ]
    props: HeroProps


class AboutSectionConfig(SectionBase):
    type: Literal["about"]
    variant: Literal[
        "text-only",
        "image-left",
        "image-right",
        "fullscreen-image",
        "editorial-story",
        "founder-portrait",
        "manifesto",
    ]
    props: AboutProps


class ServicesSectionConfig(SectionBase):
    type: Literal["services"]
    variant: Literal[
        "cards",
        "list",
        "icon-grid",
        "bento",
        "photo-cards",
        "numbered-list",
        "alternating-rows",
    ]
    props: ServicesProps


class PricingSectionConfig(SectionBase):
    type: Literal["pricing"]
    variant: Literal["cards", "simple-list"]
    props: PricingProps


class GallerySectionConfig(SectionBase):
    type: Literal["gallery"]
    variant: Literal[
        "grid",
        "masonry",
        "featured",
        "editorial-tiles",
        "asymmetric-grid",
        "lookbook",
        "hover-captions",
    ]
    props: GalleryProps


class TestimonialsSectionConfig(SectionBase):
    type: Literal["testimonials"]
    variant: Literal["cards", "featured-quote"]
    props: TestimonialsProps


class CtaSectionConfig(SectionBase):
    type: Literal["cta"]
    variant: Literal["simple", "banner", "image-background"]
    props: CtaProps


class ContactSectionConfig(SectionBase):
    type: Literal["contact"]
    variant: Literal["simple", "split", "map-right"]
    props: ContactProps


class FooterSectionConfig(SectionBase):
    type: Literal["footer"]
    variant: Literal[
        "basic",
        "mega-columns",
        "editorial-wordmark",
        "minimal-inline",
    ]
    props: FooterProps


SiteSection = Annotated[
    NavbarSectionConfig
    | HeroSectionConfig
    | AboutSectionConfig
    | ServicesSectionConfig
    | PricingSectionConfig
    | GallerySectionConfig
    | TestimonialsSectionConfig
    | CtaSectionConfig
    | ContactSectionConfig
    | FooterSectionConfig,
    Field(discriminator="type"),
]


class OwnerBrief(BaseModel):
    """Owner-typed wizard facts. Persist as-is; never treat generated copy as the brief."""

    businessType: str | None = None
    description: str | None = None
    servicesText: str | None = None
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
    templateId: str | None = None
    inspirationId: str | None = None
    referenceStoragePath: str | None = None
    referenceRationale: str | None = None


class WebsiteConfig(BaseModel):
    siteName: str = Field(min_length=1)
    theme: ThemeConfig
    sections: list[SiteSection] = Field(min_length=1)
    ownerBrief: OwnerBrief | None = None

    @field_validator("siteName")
    @classmethod
    def site_name_nonempty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("siteName must be non-empty")
        return cleaned
