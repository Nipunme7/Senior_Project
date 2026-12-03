from fastapi.testclient import TestClient

from main import app
from services.draft_skeleton import build_draft_skeleton

client = TestClient(app)


def test_build_draft_skeleton_locks_recipe_and_navbar():
    config = build_draft_skeleton(
        business_name="Rubaiyat",
        business_type="winery",
        style="luxury",
        template_id="auto-detail",
        services=["Tastings", "Events"],
        contact={"phone": "555-0100"},
        selected_sections=["navbar", "hero", "services", "about", "contact", "footer"],
        image_count=4,
        primary_color="#0c0c0c",
        secondary_color="#f4efe7",
        accent_color="#c4a579",
        navbar_variant="transparent-overlay",
        navbar_links=[
            {"label": "Offer", "href": "#services_01"},
            {"label": "Book", "href": "https://example.com/book"},
            {"label": "Visit", "href": "#contact_01"},
        ],
        navbar_cta_label="Call",
        navbar_cta_href="tel:5550100",
    )
    assert config.theme.templateId == "auto-detail"
    assert config.siteName == "Rubaiyat"
    types = [s.type for s in config.sections]
    assert types[0] == "navbar"
    assert "hero" in types
    navbar = next(s for s in config.sections if s.type == "navbar")
    assert navbar.variant == "transparent-overlay"
    assert navbar.props.links is not None
    hrefs = [link.href for link in navbar.props.links]
    assert "#services_01" in hrefs
    # External / invented destinations are rewritten to in-page anchors.
    assert all(href.startswith("#") for href in hrefs)
    assert "#contact_01" in hrefs
    assert navbar.props.ctaHref == "#contact_01" or (
        navbar.props.ctaHref and navbar.props.ctaHref.startswith("#")
    )
    hero = next(s for s in config.sections if s.type == "hero")
    assert hero.id == "hero_01"
    services = next(s for s in config.sections if s.type == "services")
    assert services.id == "services_01"


def test_draft_skeleton_route(monkeypatch):
    async def fake_user():
        from services.auth import AuthenticatedUser

        return AuthenticatedUser(id="u1", email="a@b.com")

    from services import auth as auth_mod

    app.dependency_overrides[auth_mod.get_current_user] = fake_user
    try:
        response = client.post(
            "/v1/sites/draft-skeleton",
            json={
                "businessName": "Apex",
                "templateId": "auto-detail",
                "style": "luxury",
                "sections": ["navbar", "hero", "services", "footer"],
                "navbarLinks": [
                    {"label": "Offer", "href": "#services_01"},
                ],
            },
            headers={"Authorization": "Bearer test"},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["sectionCount"] >= 3
        assert "hero" in body["sectionTypes"]
        ids = [s["id"] for s in body["config"]["sections"]]
        assert "hero_01" in ids
        assert "services_01" in ids
    finally:
        app.dependency_overrides.clear()
