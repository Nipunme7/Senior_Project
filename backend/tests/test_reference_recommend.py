from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from services.reference_recommend import (
    recommend_from_curated_style,
    recommend_from_reference,
)

client = TestClient(app)


def test_recommend_from_curated_style_locks_template():
    result = recommend_from_curated_style(style="luxury", template_id="auto-detail")
    assert result["templateId"] == "auto-detail"
    assert result["style"] == "luxury"
    assert "hero" in result["suggestedSections"]
    assert result["navHints"][0]["mode"] == "scroll"
    assert result["primaryColor"].startswith("#")


def test_recommend_from_reference_validates_gemini_payload():
    fake = {
        "templateId": "cafe-hospitality",
        "style": "minimal",
        "primaryColor": "#faf8f4",
        "secondaryColor": "#171615",
        "accentColor": "#957257",
        "suggestedSections": ["navbar", "hero", "services", "about", "contact", "footer"],
        "navHints": [
            {"label": "Menu", "mode": "scroll", "target": "services"},
            {"label": "Reserve", "mode": "external", "target": "https://example.com/book"},
            {"label": "Bad", "mode": "external", "target": "not-a-url"},
        ],
        "rationale": "Soft hospitality look",
    }

    class FakeSettings:
        gemini_configured = True
        gemini_api_key = "test"

    tiny_png = (
        "data:image/png;base64,"
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    )

    with patch(
        "services.reference_recommend.generate_website_config_json",
        return_value=fake,
    ):
        result = recommend_from_reference(
            settings=FakeSettings(),  # type: ignore[arg-type]
            image_data_url=tiny_png,
            business_name="Rubaiyat",
        )

    assert result["templateId"] == "cafe-hospitality"
    assert result["style"] == "minimal"
    assert len(result["navHints"]) == 2
    assert result["navHints"][1]["mode"] == "external"


def test_recommend_from_reference_route_curated(monkeypatch):
    async def fake_user():
        from services.auth import AuthenticatedUser

        return AuthenticatedUser(id="u1", email="a@b.com")

    from services import auth as auth_mod

    app.dependency_overrides[auth_mod.get_current_user] = fake_user
    try:
        response = client.post(
            "/v1/sites/recommend-from-reference",
            json={"style": "modern", "templateId": "home-trades"},
            headers={"Authorization": "Bearer test"},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["templateId"] == "home-trades"
        assert body["style"] == "modern"
        assert isinstance(body["navHints"], list)
    finally:
        app.dependency_overrides.clear()
