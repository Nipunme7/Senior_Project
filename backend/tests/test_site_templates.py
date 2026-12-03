from ai.normalize import normalize_ai_website_config
from ai.prompts import build_generation_prompt, resolve_requested_sections
from component_catalog.catalog import VARIANTS_BY_TYPE
from component_catalog.site_templates import (
    SITE_TEMPLATE_IDS,
    SITE_TEMPLATES,
    get_template,
    recipe_variant_for_type,
    resolve_template_id,
)
from schemas.website_config import WebsiteConfig
from services.validation import validate_website_config


def test_template_ids_and_defaults():
    assert SITE_TEMPLATE_IDS == (
        "auto-detail",
        "cafe-hospitality",
        "beauty-care",
        "home-trades",
        "fitness-wellness",
        "professional-services",
        "essential",
    )
    assert resolve_template_id("groundwork", None) == "home-trades"
    assert resolve_template_id("essential", None) == "essential"
    assert resolve_template_id(None, "luxury") == "beauty-care"
    assert resolve_template_id(None, "minimal") == "cafe-hospitality"
    assert resolve_template_id(None, "professional") == "professional-services"
    assert resolve_template_id(None, "modern") == "home-trades"
    assert resolve_template_id("clear-professional", "luxury") == "professional-services"
    assert resolve_template_id("noir-cinematic", None) == "auto-detail"
    assert resolve_template_id("quiet-minimal", None) == "cafe-hospitality"
    assert resolve_template_id("atelier-editorial", None) == "beauty-care"


def test_resolve_sections_follows_template_recipe():
    assert resolve_requested_sections(
        ["navbar", "about", "services", "contact"],
        template_id="auto-detail",
        style="luxury",
    ) == [
        "navbar",
        "hero",
        "about",
        "services",
        "contact",
        "footer",
    ]


def test_prompt_locks_template_variants():
    prompt = build_generation_prompt(
        business_name="Apex Auto Studio",
        business_type="detailing",
        description=None,
        services=["Paint correction"],
        contact={"phone": "555"},
        style="luxury",
        template_id="auto-detail",
        media=[{"id": "m1", "kind": "image"}],
        sections=["hero", "about", "services", "contact", "footer"],
    )
    assert 'Use site template "auto-detail"' in prompt
    assert '"variant":"fullscreen-image"' in prompt
    assert '"variant":"photo-cards"' in prompt
    assert "theme.templateId MUST equal" in prompt
    assert "Auto / service shop" in prompt


def test_prompt_prefers_video_background_when_video_present():
    prompt = build_generation_prompt(
        business_name="Apex Auto Studio",
        business_type="detailing",
        description=None,
        services=["Ceramic"],
        contact=None,
        style="luxury",
        template_id="auto-detail",
        media=[
            {"id": "v1", "kind": "video"},
            {"id": "m1", "kind": "image"},
        ],
        sections=["hero", "footer"],
    )
    assert '"variant":"video-background"' in prompt
    assert "video media id is available" in prompt


def test_normalize_forces_template_variants_over_ai():
    raw = {
        "siteName": "Apex Auto Studio",
        "theme": {
            "style": "luxury",
            "primaryColor": "#111",
            "accentColor": "#c4a579",
            "templateId": "wrong-ai-id",
        },
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {"headline": "Apex Auto Studio"},
            },
            {
                "id": "services_01",
                "type": "services",
                "variant": "cards",
                "props": {"items": [{"name": "Detail"}]},
            },
            {
                "id": "footer_01",
                "type": "footer",
                "variant": "basic",
                "props": {},
            },
        ],
    }
    normalized = normalize_ai_website_config(
        raw,
        fallback_site_name="Apex Auto Studio",
        fallback_template_id="auto-detail",
        image_count=3,
    )
    config = validate_website_config(WebsiteConfig.model_validate(normalized))
    assert config.theme.templateId == "auto-detail"
    hero = next(section for section in config.sections if section.type == "hero")
    services = next(section for section in config.sections if section.type == "services")
    assert hero.variant == "fullscreen-image"
    assert services.variant == "photo-cards"


def test_cafe_falls_back_without_images():
    template = get_template("cafe-hospitality")
    assert recipe_variant_for_type(template, "hero", image_count=0) == "typographic-only"
    assert recipe_variant_for_type(template, "hero", image_count=2) == "fullscreen-image"
    assert (
        recipe_variant_for_type(template, "hero", image_count=1, video_count=1)
        == "video-background"
    )


def test_visual_templates_prefer_fullscreen_about_with_photos():
    auto = get_template("auto-detail")
    assert recipe_variant_for_type(auto, "about", image_count=1) == "image-right"
    assert recipe_variant_for_type(auto, "about", image_count=2) == "fullscreen-image"
    cafe = get_template("cafe-hospitality")
    assert recipe_variant_for_type(cafe, "about", image_count=2) == "fullscreen-image"


def test_home_trades_and_professional_recipes():
    home = get_template("home-trades")
    assert recipe_variant_for_type(home, "services", image_count=2) == "icon-grid"
    assert recipe_variant_for_type(home, "contact", image_count=0) == "map-right"

    pro = get_template("professional-services")
    assert recipe_variant_for_type(pro, "hero", image_count=2) == "split-left"
    assert recipe_variant_for_type(pro, "footer", image_count=0) == "mega-columns"


def test_essential_is_typography_first():
    essential = get_template("essential")
    assert recipe_variant_for_type(essential, "hero", image_count=0) == "typographic-only"
    assert recipe_variant_for_type(essential, "about", image_count=0) == "text-only"


def test_recipe_variants_exist_in_catalog():
    for template in SITE_TEMPLATES.values():
        for section in template["sections"]:
            section_type = section["type"]
            allowed = VARIANTS_BY_TYPE[section_type]
            assert section["variant"] in allowed
            for slot in section.get("slotVariants") or []:
                assert slot in allowed

