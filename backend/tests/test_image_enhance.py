import jwt

from ai.image_enhance import enhance_owner_photo

TEST_JWT_SECRET = "test-secret-at-least-32-bytes-long!!"


def _tiny_jpeg_data_url() -> str:
    return (
        "data:image/jpeg;base64,"
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhUQEhIVFhUVFRUVFRUVFRUWFxUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAbAAACAwEBAQAAAAAAAAAAAAADBAECBQYAB//EABUBAQEAAAAAAAAAAAAAAAAAAAAB/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6E//xAAZEAACAwEAAAAAAAAAAAAAAAABAgADURL/2gAIAQEAAQUCfZWf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAGBAAAwEBAAAAAAAAAAAAAAAAAAERITH/2gAIAQEABj8CqZ//xAAaEAEAAwADAAAAAAAAAAAAAAABABEhMUFR/9oACAEBAAE/Ic1mN6mP/9k="
    )


def test_enhance_owner_photo_returns_data_url(monkeypatch):
    from ai import image_enhance as module

    class FakeResponse:
        status_code = 200

        def json(self):
            return {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "inlineData": {
                                        "mimeType": "image/png",
                                        "data": "aaaa",
                                    }
                                }
                            ]
                        }
                    }
                ]
            }

    def fake_post(url, json=None, timeout=None):
        assert "gemini-2.5-flash-image" in url
        assert json["generationConfig"]["responseModalities"] == ["TEXT", "IMAGE"]
        return FakeResponse()

    monkeypatch.setattr(module.httpx, "post", fake_post)

    class Settings:
        gemini_api_key = "test"
        gemini_image_model = "gemini-2.5-flash-image"

    result = enhance_owner_photo(
        settings=Settings(),  # type: ignore[arg-type]
        image_data_url=_tiny_jpeg_data_url(),
        business_name="Apex Auto Studio",
        business_type="detailing",
        role_hint="Front page / hero",
    )
    assert result["mimeType"] == "image/png"
    assert result["imageDataUrl"].startswith("data:image/png;base64,")


def test_enhance_image_requires_auth(client):
    response = client.post(
        "/v1/sites/enhance-image",
        json={
            "imageDataUrl": _tiny_jpeg_data_url(),
            "businessName": "Shop",
        },
    )
    assert response.status_code == 401


def test_enhance_image_endpoint(client, monkeypatch):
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

    def fake_enhance(**_kwargs):
        return {
            "mimeType": "image/jpeg",
            "imageDataUrl": "data:image/jpeg;base64,abc",
        }

    monkeypatch.setattr(
        "routes.sites.enhance_owner_photo",
        fake_enhance,
    )

    response = client.post(
        "/v1/sites/enhance-image",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "imageDataUrl": _tiny_jpeg_data_url(),
            "businessName": "Everest Coffee",
            "roleHint": "About / story",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["mimeType"] == "image/jpeg"
    assert "imageDataUrl" in body
    get_settings.cache_clear()
