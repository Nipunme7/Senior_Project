from ai.assemble import assemble_website_config_from_content, looks_like_content_payload
from ai.normalize import normalize_ai_website_config
from schemas.website_config import WebsiteConfig
from services.validation import validate_website_config


def test_looks_like_content_payload():
    assert looks_like_content_payload(
        {"content": {"hero_01": {"headline": "Hi"}}, "mediaAssignments": {}}
    )
    assert not looks_like_content_payload(
        {"siteName": "X", "theme": {}, "sections": []}
    )


def test_assemble_locks_variants_from_recipe():
    raw = {
        "content": {
            "hero_01": {
                "headline": "Apex Auto Studio",
                "subheadline": "Paint correction and ceramic.",
                "ctaLabel": "Book now",
            },
            "services_01": {
                "heading": "Services",
                "items": [{"name": "Ceramic", "description": "Multi-year coat"}],
            },
            "contact_01": {"phone": "555-0100"},
            "footer_01": {"brandName": "Apex Auto Studio"},
        },
        "mediaAssignments": {"hero_01": ["m1"]},
    }
    assembled = assemble_website_config_from_content(
        raw,
        business_name="Apex Auto Studio",
        business_type="detailing",
        style="luxury",
        template_id="auto-detail",
        services=["Ceramic"],
        contact={"phone": "555-0100"},
        selected_sections=["hero", "services", "contact", "footer"],
        image_count=2,
        video_count=0,
    )
    normalized = normalize_ai_website_config(
        assembled,
        fallback_site_name="Apex Auto Studio",
        fallback_template_id="auto-detail",
        image_count=2,
    )
    config = validate_website_config(WebsiteConfig.model_validate(normalized))
    assert config.theme.templateId == "auto-detail"
    assert config.theme.templateVersion == 3
    hero = next(section for section in config.sections if section.type == "hero")
    services = next(section for section in config.sections if section.type == "services")
    assert hero.variant == "fullscreen-image"
    assert hero.props.headline == "Apex Auto Studio"
    assert hero.mediaIds == ["m1"]
    assert services.variant == "photo-cards"


def test_assemble_prefers_video_variant_when_video_present():
    raw = {"content": {"hero_01": {"headline": "Shop"}, "footer_01": {}}}
    assembled = assemble_website_config_from_content(
        raw,
        business_name="Shop",
        template_id="auto-detail",
        selected_sections=["hero", "footer"],
        image_count=1,
        video_count=1,
    )
    hero = assembled["sections"][0]
    assert hero["variant"] == "video-background"
