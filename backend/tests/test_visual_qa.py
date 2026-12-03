from schemas.website_config import WebsiteConfig
from services.visual_qa import run_visual_qa


def _tiny_jpeg_data_url() -> str:
    # Minimal valid JPEG (1x1) base64.
    return (
        "data:image/jpeg;base64,"
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wCEAAkGBxISEhUQEhIVFhUVFRUVFRUVFRUWFxUYHSggGBolGxUVITEhJSkrLi4uFx8zODMtNygtLisBCgoKDg0OGxAQGy0lHyUtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLf/AABEIAAEAAQMBIgACEQEDEQH/xAAbAAACAwEBAQAAAAAAAAAAAAADBAECBQYAB//EABUBAQEAAAAAAAAAAAAAAAAAAAAB/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEAMQAAAB6E//xAAZEAACAwEAAAAAAAAAAAAAAAABAgADURL/2gAIAQEAAQUCfZWf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAGBAAAwEBAAAAAAAAAAAAAAAAAAERITH/2gAIAQEABj8CqZ//xAAaEAEAAwADAAAAAAAAAAAAAAABABEhMUFR/9oACAEBAAE/Ic1mN6mP/9k="
    )


def test_visual_qa_applies_compact_patches(monkeypatch):
    from services import visual_qa as visual_qa_module

    incoming = WebsiteConfig.model_validate(
        {
            "siteName": "Apex Auto Studio",
            "theme": {
                "style": "luxury",
                "primaryColor": "#111111",
                "secondaryColor": "#F4EFE7",
                "accentColor": "#C4A579",
                "templateId": "auto-detail",
                "visualQaPassed": False,
            },
            "sections": [
                {
                    "id": "hero_01",
                    "type": "hero",
                    "variant": "luxury-centered",
                    "props": {"headline": "Apex Auto Studio", "subheadline": "Detailing"},
                },
                {
                    "id": "footer_01",
                    "type": "footer",
                    "variant": "minimal-inline",
                    "props": {"brandName": "Apex Auto Studio"},
                },
            ],
        }
    )

    def fake_gemini(*, settings, prompt, image_base64=None, image_mime_type="image/jpeg", **_kwargs):
        assert image_base64
        assert "sectionPatches" in prompt
        assert "NOT a full WebsiteConfig" in prompt or "compact JSON patch" in prompt
        return {
            "visualQaPassed": True,
            "sectionPatches": [
                {
                    "id": "hero_01",
                    "props": {"subheadline": "Paint correction in Decorah"},
                }
            ],
            "notes": "Tightened hero subheadline",
        }

    monkeypatch.setattr(visual_qa_module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    fixed = run_visual_qa(
        settings=Settings(),  # type: ignore[arg-type]
        config=incoming,
        image_data_url=_tiny_jpeg_data_url(),
    )
    assert fixed.theme.visualQaPassed is True
    assert fixed.siteName == "Apex Auto Studio"
    assert fixed.sections[0].props.subheadline == "Paint correction in Decorah"
    assert fixed.sections[0].props.headline == "Apex Auto Studio"


def test_visual_qa_accepts_legacy_full_config(monkeypatch):
    from services import visual_qa as visual_qa_module

    incoming = WebsiteConfig.model_validate(
        {
            "siteName": "Apex Auto Studio",
            "theme": {
                "style": "luxury",
                "primaryColor": "#111111",
                "secondaryColor": "#F4EFE7",
                "accentColor": "#C4A579",
                "templateId": "auto-detail",
                "visualQaPassed": False,
            },
            "sections": [
                {
                    "id": "hero_01",
                    "type": "hero",
                    "variant": "luxury-centered",
                    "props": {"headline": "Apex Auto Studio", "subheadline": "Detailing"},
                },
                {
                    "id": "footer_01",
                    "type": "footer",
                    "variant": "minimal-inline",
                    "props": {"brandName": "Apex Auto Studio"},
                },
            ],
        }
    )

    def fake_gemini(*, settings, prompt, image_base64=None, image_mime_type="image/jpeg", **_kwargs):
        payload = incoming.model_dump(mode="json")
        payload["theme"]["visualQaPassed"] = True
        payload["sections"][0]["props"]["subheadline"] = "Full-config fallback"
        return payload

    monkeypatch.setattr(visual_qa_module, "generate_website_config_json", fake_gemini)

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    fixed = run_visual_qa(
        settings=Settings(),  # type: ignore[arg-type]
        config=incoming,
        image_data_url=_tiny_jpeg_data_url(),
    )
    assert fixed.theme.visualQaPassed is True
    assert fixed.sections[0].props.subheadline == "Full-config fallback"
