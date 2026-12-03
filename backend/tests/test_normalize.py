from ai.normalize import attach_media_ids, normalize_ai_website_config
from schemas.website_config import WebsiteConfig
from services.validation import validate_website_config


def test_normalize_keeps_owner_business_name_and_scrubs_ai_copy():
    raw = {
        "siteName": "Apex Prestige Collective",
        "theme": {
            "style": "luxury",
            "primaryColor": "#111",
            "accentColor": "#222",
        },
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {
                    "headline": "Elevate Your Journey",
                    "subheadline": "A seamless curated experience",
                    "ctaLabel": "Begin your journey",
                },
            },
            {
                "id": "about_01",
                "type": "about",
                "variant": "split",
                "props": {
                    "heading": "Our Story",
                    "body": "We elevate every guest with passion.",
                },
            },
        ],
    }
    normalized = normalize_ai_website_config(
        raw,
        fallback_site_name="Joe's Cuts",
    )
    assert normalized["siteName"] == "Joe's Cuts"
    hero = normalized["sections"][0]["props"]
    assert hero["headline"] == "Joe's Cuts"
    assert hero["subheadline"] is None
    assert hero["ctaLabel"] == "Book now"
    about = normalized["sections"][1]["props"]
    assert about["body"] == "About Joe's Cuts."


def test_normalize_fixes_bad_variant_and_missing_props():
    raw = {
        "siteName": "Elite Cuts",
        "theme": {"style": "unknown-style", "primaryColor": "#000", "accentColor": "#fff"},
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "cards",
                "props": {},
            },
            {
                "id": "services_01",
                "type": "services",
                "variant": "cards",
                "props": {"items": [{"description": "no name"}]},
            },
            {
                "id": "bogus",
                "type": "not-a-section",
                "variant": "x",
                "props": {},
            },
        ],
    }

    normalized = normalize_ai_website_config(raw, image_count=2)
    config = validate_website_config(WebsiteConfig.model_validate(normalized))

    assert config.theme.style == "modern"
    # modern defaults to home-trades template → locked variants.
    assert config.theme.templateId == "home-trades"
    assert config.sections[0].type == "hero"
    assert config.sections[0].variant == "split-right"
    assert config.sections[0].props.headline == "Elite Cuts"
    assert config.sections[1].type == "services"
    assert config.sections[1].variant == "icon-grid"
    assert len(config.sections[1].props.items) >= 1
    assert all(section.type != "not-a-section" for section in config.sections)


def test_attach_media_ids_fills_hero_and_gallery():
    raw = {
        "siteName": "Shop",
        "theme": {
            "style": "modern",
            "primaryColor": "#111",
            "accentColor": "#222",
        },
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {"headline": "Hi"},
            },
            {
                "id": "gallery_01",
                "type": "gallery",
                "variant": "grid",
                "props": {"heading": "Photos"},
            },
        ],
    }
    with_media = attach_media_ids(raw, ["m1", "m2", "m3"])
    assert with_media["sections"][0]["mediaIds"] == ["m1"]
    assert with_media["sections"][1]["mediaIds"] == ["m2", "m3"]

    with_video = attach_media_ids(
        raw,
        ["m1", "m2", "v1"],
        video_media_ids=["v1"],
    )
    assert with_video["sections"][0]["mediaIds"] == ["v1", "m1"]
    assert with_video["sections"][1]["mediaIds"] == ["m2"]


def test_attach_media_ids_story_tags_spread_across_beats():
    raw = {
        "siteName": "Rubaiyat",
        "theme": {
            "style": "luxury",
            "primaryColor": "#111",
            "accentColor": "#c4a579",
            "templateId": "auto-detail",
        },
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "fullscreen-image",
                "props": {"headline": "Rubaiyat"},
                # Gemini dumped everything on the hero — tags should still win.
                "mediaIds": ["front1", "offer1", "offer2", "about1", "extra1"],
            },
            {
                "id": "services_01",
                "type": "services",
                "variant": "icon-grid",
                "props": {"heading": "Offer", "items": [{"name": "Wine"}]},
            },
            {
                "id": "about_01",
                "type": "about",
                "variant": "fullscreen-image",
                "props": {"heading": "Story", "body": "Since 1923."},
            },
            {
                "id": "contact_01",
                "type": "contact",
                "variant": "split",
                "props": {"heading": "Visit"},
            },
        ],
    }
    media_items = [
        {"id": "front1", "description": "[story:front] Front page — facade"},
        {"id": "offer1", "description": "[story:offer] What we offer — reds"},
        {"id": "offer2", "description": "[story:offer] What we offer — whites"},
        {"id": "about1", "description": "[story:about] About — cellar"},
        {"id": "extra1", "description": "[story:extra] Extra — tasting room"},
    ]
    ids = [item["id"] for item in media_items]
    result = attach_media_ids(raw, ids, media_items=media_items)
    by_type = {s["type"]: s for s in result["sections"]}
    assert by_type["hero"]["mediaIds"] == ["front1"]
    assert by_type["services"]["mediaIds"] == ["offer1", "offer2"]
    assert by_type["services"]["variant"] == "photo-cards"
    assert by_type["about"]["mediaIds"] == ["about1"]
    assert by_type["contact"]["mediaIds"] == ["extra1"]


def test_normalize_services_accepts_strings_and_brief_fallback():
    raw = {
        "siteName": "Harbor & Pine",
        "theme": {
            "style": "minimal",
            "primaryColor": "#111",
            "accentColor": "#222",
        },
        "sections": [
            {
                "id": "services_01",
                "type": "services",
                "variant": "list",
                "props": {"items": ["Full-home design", {"title": "Room refresh"}]},
            }
        ],
    }
    normalized = normalize_ai_website_config(raw)
    names = [item["name"] for item in normalized["sections"][0]["props"]["items"]]
    assert names == ["Full-home design", "Room refresh"]

    empty = {
        "siteName": "Harbor & Pine",
        "theme": {
            "style": "minimal",
            "primaryColor": "#111",
            "accentColor": "#222",
        },
        "sections": [
            {
                "id": "services_01",
                "type": "services",
                "variant": "cards",
                "props": {"items": []},
            }
        ],
    }
    filled = normalize_ai_website_config(
        empty,
        fallback_services=["Furniture sourcing", "Virtual consults"],
    )
    filled_names = [item["name"] for item in filled["sections"][0]["props"]["items"]]
    assert filled_names == ["Furniture sourcing", "Virtual consults"]
    assert filled["sections"][0]["props"]["items"][0]["description"] is None


def test_normalize_repairs_dead_navbar_hrefs_to_in_page_sections():
    raw = {
        "siteName": "Wildberry",
        "theme": {
            "style": "luxury",
            "primaryColor": "#111",
            "accentColor": "#222",
        },
        "sections": [
            {
                "id": "navbar_01",
                "type": "navbar",
                "variant": "transparent-overlay",
                "props": {
                    "brandName": "Wildberry",
                    "links": [
                        {"label": "Our Wines", "href": "#menu"},
                        {"label": "Our Story", "href": "https://example.com/story"},
                        {"label": "Contact", "href": "#contact_01"},
                    ],
                    "ctaLabel": "Visit",
                    "ctaHref": "#missing",
                },
            },
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {"headline": "Wildberry", "ctaHref": "#ghost"},
            },
            {
                "id": "about_01",
                "type": "about",
                "variant": "text-only",
                "props": {"body": "Story"},
            },
            {
                "id": "services_01",
                "type": "services",
                "variant": "cards",
                "props": {"items": [{"name": "Tasting"}]},
            },
            {
                "id": "contact_01",
                "type": "contact",
                "variant": "simple",
                "props": {"heading": "Visit"},
            },
        ],
    }
    normalized = normalize_ai_website_config(raw)
    navbar = next(s for s in normalized["sections"] if s["type"] == "navbar")
    links = {link["label"]: link["href"] for link in navbar["props"]["links"]}
    assert links["Our Wines"] == "#services_01"
    assert links["Our Story"] == "#about_01"
    assert links["Contact"] == "#contact_01"
    assert navbar["props"]["ctaHref"] == "#contact_01"
    hero = next(s for s in normalized["sections"] if s["type"] == "hero")
    assert hero["props"]["ctaHref"] == "#contact_01"


def test_normalize_unwraps_nested_config():
    raw = {
        "config": {
            "siteName": "Cafe",
            "theme": {
                "style": "minimal",
                "primaryColor": "#111",
                "accentColor": "#222",
            },
            "sections": [
                {
                    "id": "about_01",
                    "type": "about",
                    "variant": "text-only",
                    "props": {"body": "Hello"},
                }
            ],
        }
    }
    normalized = normalize_ai_website_config(raw)
    config = validate_website_config(WebsiteConfig.model_validate(normalized))
    assert config.siteName == "Cafe"
    assert config.sections[0].type == "about"


def test_normalize_merges_contact_social_from_brief():
    raw = {
        "siteName": "Joe's Cuts",
        "theme": {
            "style": "modern",
            "primaryColor": "#111",
            "accentColor": "#222",
        },
        "sections": [
            {
                "id": "contact_01",
                "type": "contact",
                "variant": "simple",
                "props": {"heading": "Visit", "phone": "555-0100"},
            },
            {
                "id": "navbar_01",
                "type": "navbar",
                "variant": "floating-pill",
                "props": {"brandName": "Joe's Cuts"},
            },
        ],
    }
    normalized = normalize_ai_website_config(
        raw,
        fallback_site_name="Joe's Cuts",
        fallback_template_id="cafe-hospitality",
        fallback_contact={
            "phone": "555-0100",
            "instagram": "https://instagram.com/joescuts",
            "facebook": "https://facebook.com/joescuts",
        },
    )
    config = validate_website_config(WebsiteConfig.model_validate(normalized))
    contact = next(section for section in config.sections if section.type == "contact")
    assert contact.props.social is not None
    assert contact.props.social.instagram == "https://instagram.com/joescuts"
    assert contact.props.social.facebook == "https://facebook.com/joescuts"
    navbar = next(section for section in config.sections if section.type == "navbar")
    assert config.theme.templateId == "cafe-hospitality"
    assert navbar.variant == "transparent-overlay"
    assert navbar.props.brandName == "Joe's Cuts"
