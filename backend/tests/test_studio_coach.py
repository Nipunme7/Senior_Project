from services.studio_coach import build_studio_coach_plan


def test_deterministic_coach_starts_navbar_then_hero():
    class Settings:
        gemini_configured = False
        gemini_api_key = ""

    result = build_studio_coach_plan(
        settings=Settings(),  # type: ignore[arg-type]
        business_name="Rivermere Estate",
        business_type="winery",
        description="Family vineyard with cold-climate wines",
        services=["Tasting", "Bottle shop"],
        inspiration_title="Luxury hospitality",
        inspiration_hint="Dark, spare, premium",
        present_types=["navbar", "hero", "footer"],
        prefer_ai=False,
        reference_image_data_url=None,
    )
    assert result["steps"][0]["sectionType"] == "navbar"
    assert result["steps"][1]["sectionType"] == "hero"
    assert result["steps"][0]["action"] == "edit"
    types = [step["sectionType"] for step in result["steps"]]
    assert "services" in types
    assert "contact" in types
    assert "Rivermere" in result["summary"]


def test_gemini_coach_falls_back_on_bad_payload(monkeypatch):
    from services import studio_coach as module

    class Settings:
        gemini_configured = True
        gemini_api_key = "test"
        gemini_model = "gemini-test"

    def fake_gemini(**_kwargs):
        return {"summary": "bad", "steps": [{"sectionType": "about"}]}

    monkeypatch.setattr(module, "generate_website_config_json", fake_gemini)
    result = build_studio_coach_plan(
        settings=Settings(),  # type: ignore[arg-type]
        business_name="Shop",
        present_types=["navbar", "hero"],
        prefer_ai=True,
    )
    assert result["steps"][0]["sectionType"] == "navbar"
    assert result["source"] == "deterministic"
