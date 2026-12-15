"""Phone-only style overrides (`mobileProps`) must persist and stay style-only."""

from ai.normalize import normalize_ai_website_config
from schemas.website_config import (
    PHONE_OVERRIDABLE_PROP_KEYS,
    WebsiteConfig,
    sanitize_mobile_props,
)


def _config(**about_extra: object) -> dict:
    about = {
        "id": "about_01",
        "type": "about",
        "variant": "fullscreen-image",
        "mediaIds": ["m1"],
        "props": {
            "heading": "Our story",
            "body": "Family land.",
            "textOffsetX": 50,
            "imagePosition": "center",
        },
    }
    about.update(about_extra)
    return {
        "siteName": "Test",
        "theme": {
            "style": "luxury",
            "primaryColor": "#111111",
            "secondaryColor": "#f4efe7",
            "accentColor": "#6b1f2f",
        },
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {"headline": "Test"},
            },
            about,
        ],
    }


def test_mobile_props_round_trip_and_do_not_touch_props():
    config = WebsiteConfig.model_validate(
        _config(mobileProps={"textOffsetX": 20, "imagePosition": "top"})
    )
    about = next(s for s in config.sections if s.id == "about_01")
    assert about.mobileProps == {"textOffsetX": 20, "imagePosition": "top"}
    # Shared props (tablet/laptop/desktop) are untouched by the phone layer.
    assert about.props.textOffsetX == 50
    assert about.props.imagePosition == "center"

    dumped = config.model_dump(mode="json")
    again = WebsiteConfig.model_validate(dumped)
    about_again = next(s for s in again.sections if s.id == "about_01")
    assert about_again.mobileProps == {"textOffsetX": 20, "imagePosition": "top"}


def test_mobile_props_strips_unknown_keys_keeps_copy():
    cleaned = sanitize_mobile_props(
        {
            "textOffsetX": 10,
            "headline": "Phone headline",
            "body": "Phone body",
            "items": [{"name": "x"}],  # nested lists stay off this layer
            "headingColor": "#ff0000",
            "headingSize": 12.5,
            "mediaVeil": "heavy",
            "ctaBackgroundColor": "#00aa00",
            "linkColor": "#ffffff",
            "script": "<script>",
        }
    )
    assert cleaned == {
        "textOffsetX": 10,
        "headline": "Phone headline",
        "body": "Phone body",
        "headingColor": "#ff0000",
        "headingSize": 12.5,
        "mediaVeil": "heavy",
        "ctaBackgroundColor": "#00aa00",
        "linkColor": "#ffffff",
    }
    assert set(cleaned).issubset(PHONE_OVERRIDABLE_PROP_KEYS)


def test_mobile_props_empty_or_invalid_becomes_none():
    assert sanitize_mobile_props({}) is None
    assert sanitize_mobile_props(None) is None
    assert sanitize_mobile_props("not a dict") is None
    assert sanitize_mobile_props({"script": "x"}) is None

    config = WebsiteConfig.model_validate(_config(mobileProps={"script": "x"}))
    about = next(s for s in config.sections if s.id == "about_01")
    assert about.mobileProps is None


def test_mobile_props_keeps_content_block_copy_and_layout():
    config = WebsiteConfig.model_validate(
        _config(
            mobileProps={
                "contentBlocks": [
                    {"size": 12, "text": "Phone copy", "kind": "paragraph"},
                    {"offsetX": 20, "href": "#x"},
                ]
            }
        )
    )
    about = next(s for s in config.sections if s.id == "about_01")
    assert about.mobileProps == {
        "contentBlocks": [
            {"size": 12, "text": "Phone copy", "kind": "paragraph"},
            {"offsetX": 20, "href": "#x"},
        ],
    }


def test_normalize_keeps_only_allowed_mobile_props():
    normalized = normalize_ai_website_config(
        _config(mobileProps={"textOffsetY": 30, "body": "overwrite", "script": "x"}),
        fallback_site_name="Test",
    )
    about = next(s for s in normalized["sections"] if s["id"] == "about_01")
    assert about["mobileProps"] == {"textOffsetY": 30, "body": "overwrite"}
