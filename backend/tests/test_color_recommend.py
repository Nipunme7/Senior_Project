import jwt

from services.color_recommend import recommend_theme_colors

TEST_JWT_SECRET = "test-secret-at-least-32-bytes-long!!"


def _tiny_jpeg_data_url() -> str:
    return (
        "data:image/jpeg;base64,"
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhUQEhIVFhUVFRUVFRUVFRUWFxUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAbAAACAwEBAQAAAAAAAAAAAAADBAECBQYAB//EABUBAQEAAAAAAAAAAAAAAAAAAAAB/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6E//xAAZEAACAwEAAAAAAAAAAAAAAAABAgADURL/2gAIAQEAAQUCfZWf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAGBAAAwEBAAAAAAAAAAAAAAAAAAERITH/2gAIAQEABj8CqZ//xAAaEAEAAwADAAAAAAAAAAAAAAABABEhMUFR/9oACAEBAAE/Ic1mN6mP/9k="
    )


def test_recommend_theme_colors_from_photos(monkeypatch):
    from services import color_recommend as module

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        assert "photo" in prompt.lower() or "image" in prompt.lower()
        assert images and len(images) == 1
        assert max_output_tokens == 8192
        return {
            "primaryColor": "#142D26",
            "secondaryColor": "#F6F1E8",
            "accentColor": "#C1A46C",
            "label": "Forest brass",
            "rationale": "Greens and warm brass from the shop photos.",
        }

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    result = recommend_theme_colors(
        settings=Settings(),  # type: ignore[arg-type]
        business_name="Everest Coffee",
        business_type="cafe",
        style="minimal",
        template_id="cafe-hospitality",
        image_data_urls=[_tiny_jpeg_data_url()],
    )
    assert result["primaryColor"] == "#142d26"
    assert result["secondaryColor"] == "#f6f1e8"
    assert result["accentColor"] == "#c1a46c"
    assert result["imageCount"] == 1
    assert "Forest" in result["label"]


def test_recommend_theme_colors_fixes_low_contrast(monkeypatch):
    from services import color_recommend as module

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        return {
            "primaryColor": "#111111",
            "secondaryColor": "#222222",
            "accentColor": "#111111",
            "label": "Too close",
            "rationale": "Bad contrast on purpose.",
        }

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    result = recommend_theme_colors(
        settings=Settings(),  # type: ignore[arg-type]
        business_name="Shop",
        image_data_urls=None,
    )
    assert result["primaryColor"] == "#111111"
    assert result["secondaryColor"] == "#f4efe7"
    assert result["accentColor"] != "#111111"


def test_color_prompt_mentions_photos():
    from ai.color_prompt import build_color_recommend_prompt

    prompt = build_color_recommend_prompt(
        business_name="Everest Coffee",
        business_type="cafe",
        image_count=2,
    )
    assert "Everest Coffee" in prompt
    assert "2 photo" in prompt
    assert "primaryColor" in prompt


def test_color_prompt_prioritizes_site_look_over_photos():
    from ai.color_prompt import build_color_recommend_prompt

    prompt = build_color_recommend_prompt(
        business_name="Elite Cuts",
        business_type="barbershop",
        style="luxury",
        template_id="beauty-care",
        style_hint="Dark backgrounds, gold accents, spare copy.",
        image_count=2,
    )
    assert "Priority order" in prompt
    assert "Do NOT blindly sample" in prompt
    assert "luxury" in prompt.lower()
    assert "Beauty" in prompt or "beauty-care" in prompt
    assert "Owner look hint" in prompt
    assert "without abandoning the website style" in prompt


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


def test_recommend_colors_requires_auth(client):
    response = client.post(
        "/v1/sites/recommend-colors",
        json={"businessName": "Everest Coffee"},
    )
    assert response.status_code == 401


def test_recommend_colors_endpoint(client, monkeypatch):
    headers = _auth_headers(monkeypatch)

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        assert images and len(images) == 1
        return {
            "primaryColor": "#1B3A2F",
            "secondaryColor": "#F7F3EB",
            "accentColor": "#C9A45C",
            "label": "Moss cream",
            "rationale": "Pulled from the cafe interior greens.",
        }

    monkeypatch.setattr(
        "services.color_recommend.generate_website_config_json",
        fake_gemini,
    )

    response = client.post(
        "/v1/sites/recommend-colors",
        headers=headers,
        json={
            "businessName": "Everest Coffee",
            "businessType": "cafe",
            "style": "minimal",
            "templateId": "cafe-hospitality",
            "imageDataUrls": [_tiny_jpeg_data_url()],
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["primaryColor"] == "#1b3a2f"
    assert body["secondaryColor"] == "#f7f3eb"
    assert body["accentColor"] == "#c9a45c"
    assert body["imageCount"] == 1
    assert "Moss" in body["label"]
    from services.settings import get_settings

    get_settings.cache_clear()
