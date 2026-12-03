from copy import deepcopy
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from services.draft_skeleton import build_draft_skeleton
from services.section_regenerate import regenerate_section

client = TestClient(app)


def _base_config():
    return build_draft_skeleton(
        business_name="Rubaiyat",
        template_id="auto-detail",
        style="luxury",
        services=["Tastings"],
        selected_sections=["navbar", "hero", "services", "about", "contact", "footer"],
        image_count=2,
        navbar_links=[
            {"label": "Offer", "href": "#services_01"},
            {"label": "Visit", "href": "#contact_01"},
        ],
    )


def test_regenerate_section_only_mutates_target():
    config = _base_config()
    before = config.model_dump(mode="python")
    navbar_before = deepcopy(
        next(s for s in before["sections"] if s["type"] == "navbar")
    )

    class FakeSettings:
        gemini_configured = True
        gemini_api_key = "test"

    fake_ai = {
        "content": {
            "hero_01": {
                "headline": "Rubaiyat",
                "subheadline": "Local wines.",
                "ctaLabel": "Visit",
            }
        },
        "mediaAssignments": {"hero_01": ["m1"]},
    }

    with patch(
        "services.section_regenerate.generate_website_config_json",
        return_value=fake_ai,
    ):
        result = regenerate_section(
            settings=FakeSettings(),  # type: ignore[arg-type]
            config=config,
            section_id="hero_01",
            business_name="Rubaiyat",
            media=[{"id": "m1", "kind": "image", "description": "[story:front] front"}],
        )

    hero = next(s for s in result.sections if s.id == "hero_01")
    assert hero.props.headline == "Rubaiyat"
    assert hero.mediaIds == ["m1"]
    navbar = next(s for s in result.sections if s.type == "navbar")
    assert [link.model_dump() for link in (navbar.props.links or [])] == navbar_before[
        "props"
    ]["links"]


def test_regenerate_preserves_owner_image_fit_and_media():
    """AI must not reset Photo fit / dimming or drop the owner's photo."""
    config = _base_config()
    data = config.model_dump(mode="python")
    about = next(s for s in data["sections"] if s["id"] == "about_01")
    about["props"]["imageFit"] = "contain"
    about["props"]["imagePosition"] = "top"
    about["props"]["mediaVeil"] = "none"
    about["mediaIds"] = ["owner-photo"]
    about["mobileMediaIds"] = ["phone-photo"]
    about["mobileProps"] = {"textOffsetX": 15, "imagePosition": "bottom"}
    about["variant"] = "fullscreen-image"

    class FakeSettings:
        gemini_configured = True
        gemini_api_key = "test"

    fake_ai = {
        "content": {
            "about_01": {
                "heading": "Rooted here",
                "body": "Family land.",
                # Malicious / accidental layout overwrite from the model:
                "imageFit": "cover",
                "mediaVeil": "heavy",
            }
        },
        "mediaAssignments": {},
    }

    with patch(
        "services.section_regenerate.generate_website_config_json",
        return_value=fake_ai,
    ):
        result = regenerate_section(
            settings=FakeSettings(),  # type: ignore[arg-type]
            config=data,
            section_id="about_01",
            business_name="Rubaiyat",
            media=[
                {
                    "id": "owner-photo",
                    "kind": "image",
                    "description": "[story:story] bottles",
                },
                {
                    "id": "phone-photo",
                    "kind": "image",
                    "description": "[story:story] bottles portrait",
                },
            ],
        )

    about_out = next(s for s in result.sections if s.id == "about_01")
    assert about_out.props.heading == "Rooted here"
    assert about_out.props.imageFit == "contain"
    assert about_out.props.imagePosition == "top"
    assert about_out.props.mediaVeil == "none"
    assert about_out.mediaIds == ["owner-photo"]
    assert about_out.mobileMediaIds == ["phone-photo"]
    # Phone-only layout survives an AI rewrite and never leaks into shared props.
    assert about_out.mobileProps == {"textOffsetX": 15, "imagePosition": "bottom"}
    assert about_out.props.imagePosition == "top"
    assert about_out.variant == "fullscreen-image"


def test_regenerate_section_route(monkeypatch):
    config = _base_config()
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    from services.settings import get_settings

    get_settings.cache_clear()

    async def fake_user():
        from services.auth import AuthenticatedUser

        return AuthenticatedUser(id="u1", email="a@b.com")

    from services import auth as auth_mod

    app.dependency_overrides[auth_mod.get_current_user] = fake_user
    fake_ai = {
        "content": {"about_01": {"heading": "Our story", "body": "Family winery."}},
        "mediaAssignments": {},
    }
    try:
        with patch(
            "services.section_regenerate.generate_website_config_json",
            return_value=fake_ai,
        ):
            response = client.post(
                "/v1/sites/regenerate-section",
                json={
                    "config": config.model_dump(mode="json"),
                    "sectionId": "about_01",
                    "businessName": "Rubaiyat",
                },
                headers={"Authorization": "Bearer test"},
            )
        assert response.status_code == 200
        body = response.json()
        assert body["sectionId"] == "about_01"
        about = next(s for s in body["config"]["sections"] if s["id"] == "about_01")
        assert about["props"]["heading"] == "Our story"
    finally:
        app.dependency_overrides.clear()
        get_settings.cache_clear()
