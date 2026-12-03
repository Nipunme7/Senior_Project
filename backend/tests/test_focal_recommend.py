import jwt

from services.focal_recommend import recommend_phone_focus

TEST_JWT_SECRET = "test-secret-at-least-32-bytes-long!!"


def _tiny_jpeg_data_url() -> str:
    return (
        "data:image/jpeg;base64,"
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhUQEhIVFhUVFRUVFRUVFRUWFxUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAbAAACAwEBAQAAAAAAAAAAAAADBAECBQYAB//EABUBAQEAAAAAAAAAAAAAAAAAAAAB/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6E//xAAZEAACAwEAAAAAAAAAAAAAAAABAgADURL/2gAIAQEAAQUCfZWf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAGBAAAwEBAAAAAAAAAAAAAAAAAAERITH/2gAIAQEABj8CqZ//xAAaEAEAAwADAAAAAAAAAAAAAAABABEhMUFR/9oACAEBAAE/Ic1mN6mP/9k="
    )


def test_recommend_phone_focus_returns_position(monkeypatch):
    from services import focal_recommend as module

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        assert "imagePosition" in prompt
        assert "phone" in prompt.lower()
        assert images and len(images) == 1
        return {
            "imagePosition": "top",
            "rationale": "Keep the bottle label in the upper third.",
        }

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    result = recommend_phone_focus(
        settings=Settings(),  # type: ignore[arg-type]
        image_data_url=_tiny_jpeg_data_url(),
        business_name="Valley Wines",
        business_type="winery",
        section_type="hero",
    )
    assert result["imagePosition"] == "top"
    assert "bottle" in result["rationale"].lower()


def test_recommend_phone_focus_rejects_invalid_position(monkeypatch):
    from services import focal_recommend as module

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        return {"imagePosition": "left", "rationale": "bad"}

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    result = recommend_phone_focus(
        settings=Settings(),  # type: ignore[arg-type]
        image_data_url=_tiny_jpeg_data_url(),
        business_name="Shop",
    )
    assert result["imagePosition"] == "center"


def test_focal_prompt_mentions_phone_crop():
    from ai.focal_prompt import build_focal_recommend_prompt

    prompt = build_focal_recommend_prompt(
        business_name="Valley Wines",
        business_type="winery",
        section_type="hero",
    )
    assert "Valley Wines" in prompt
    assert "imagePosition" in prompt
    assert "phone" in prompt.lower()


def _auth_headers(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
    from services.settings import get_settings

    get_settings.cache_clear()
    token = jwt.encode(
        {"sub": "user-ai", "email": "owner@example.com", "aud": "authenticated"},
        TEST_JWT_SECRET,
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


def test_recommend_focal_requires_auth(client):
    response = client.post(
        "/v1/sites/recommend-focal",
        json={
            "imageDataUrl": _tiny_jpeg_data_url(),
            "businessName": "Valley Wines",
        },
    )
    assert response.status_code == 401


def test_recommend_focal_route(client, monkeypatch):
    headers = _auth_headers(monkeypatch)

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        assert images and len(images) == 1
        return {
            "imagePosition": "bottom",
            "rationale": "Product sits on the lower shelf.",
        }

    monkeypatch.setattr(
        "services.focal_recommend.generate_website_config_json",
        fake_gemini,
    )

    response = client.post(
        "/v1/sites/recommend-focal",
        headers=headers,
        json={
            "imageDataUrl": _tiny_jpeg_data_url(),
            "businessName": "Valley Wines",
            "businessType": "winery",
            "sectionType": "about",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["imagePosition"] == "bottom"
    assert "shelf" in body["rationale"].lower()
    from services.settings import get_settings

    get_settings.cache_clear()
