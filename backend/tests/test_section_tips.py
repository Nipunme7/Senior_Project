import jwt

from services.section_tips import recommend_section_tips

TEST_JWT_SECRET = "test-secret-at-least-32-bytes-long!!"


def _tiny_jpeg_data_url() -> str:
    return (
        "data:image/jpeg;base64,"
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhUQEhIVFhUVFRUVFRUVFRUWFxUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAbAAACAwEBAQAAAAAAAAAAAAADBAECBQYAB//EABUBAQEAAAAAAAAAAAAAAAAAAAAB/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6E//xAAZEAACAwEAAAAAAAAAAAAAAAABAgADURL/2gAIAQEAAQUCfZWf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAGBAAAwEBAAAAAAAAAAAAAAAAAAERITH/2gAIAQEABj8CqZ//xAAaEAEAAwADAAAAAAAAAAAAAAABABEhMUFR/9oACAEBAAE/Ic1mN6mP/9k="
    )


def test_recommend_section_tips_keeps_short_unique_lines(monkeypatch):
    from services import section_tips as module

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        assert "hero" in prompt.lower()
        assert "fullscreen-image" in prompt
        assert "split-right" in prompt
        assert "do not write replacement" in prompt.lower()
        assert images and len(images) == 2
        return {
            "tips": [
                "Use one wide vineyard photo like the reference.",
                "Keep the heading to a few words.",
                "Use one wide vineyard photo like the reference.",
                "<b>Ignore tags</b> and keep the button short.",
                "x",
            ]
        }

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    result = recommend_section_tips(
        settings=Settings(),  # type: ignore[arg-type]
        section_type="hero",
        section_title="Main front page",
        business_name="Valley Wines",
        variant="fullscreen-image",
        template_id="cafe-hospitality",
        allowed_variants=["fullscreen-image", "split-right", "centered"],
        photo_count=1,
        editor_state={"headlineChars": "42", "imageFit": "cover"},
        reference_image_data_url=_tiny_jpeg_data_url(),
        section_image_data_url=_tiny_jpeg_data_url(),
    )
    assert result["tips"][0].startswith("Use one wide")
    assert len(result["tips"]) == 3
    assert all("<" not in tip for tip in result["tips"])


def test_recommend_section_tips_skips_bad_snapshot(monkeypatch):
    from services import section_tips as module

    def fake_gemini(*, settings, prompt, images=None, **_kwargs):
        assert images is None or len(images) <= 1
        return {"tips": ["Set photo fit to contain so the bottles stay whole."]}

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    result = recommend_section_tips(
        settings=Settings(),  # type: ignore[arg-type]
        section_type="services",
        section_title="Wines",
        section_image_data_url="data:image/jpeg;base64,",
    )
    assert result["tips"] == [
        "Set photo fit to contain so the bottles stay whole.",
    ]


def test_section_tips_requires_auth(client):
    response = client.post(
        "/v1/sites/section-tips",
        json={"sectionType": "hero"},
    )
    assert response.status_code == 401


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


def test_section_tips_route(client, monkeypatch):
    headers = _auth_headers(monkeypatch)

    def fake_gemini(*, settings, prompt, images=None, max_output_tokens=None, **_kwargs):
        return {"tips": ["Match the reference crop on this photo."]}

    monkeypatch.setattr(
        "services.section_tips.generate_website_config_json",
        fake_gemini,
    )

    response = client.post(
        "/v1/sites/section-tips",
        headers=headers,
        json={
            "sectionType": "hero",
            "sectionTitle": "Main front page",
            "businessName": "Valley Wines",
            "sectionImageDataUrl": _tiny_jpeg_data_url(),
        },
    )
    assert response.status_code == 200
    assert response.json()["tips"] == ["Match the reference crop on this photo."]
    from services.settings import get_settings

    get_settings.cache_clear()
