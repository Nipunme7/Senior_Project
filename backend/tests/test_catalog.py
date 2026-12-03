def test_catalog_includes_all_section_types(client):
    response = client.get("/v1/catalog")
    assert response.status_code == 200
    body = response.json()
    assert "navbar" in body["sectionTypes"]
    assert "hero" in body["sectionTypes"]
    assert "footer" in body["sectionTypes"]
    assert "fullscreen-image" in body["variantsByType"]["hero"]
    assert "fullscreen-image" in body["variantsByType"]["about"]
    assert "manifesto" in body["variantsByType"]["about"]
    assert len(body["variantsByType"]["about"]) == 7
    assert "editorial-oversized" in body["variantsByType"]["hero"]
    assert "floating-pill" in body["variantsByType"]["navbar"]
    assert "mega-columns" in body["variantsByType"]["footer"]
    assert "basic" in body["variantsByType"]["footer"]
    assert body["siteTemplates"]["templateIds"] == [
        "auto-detail",
        "cafe-hospitality",
        "beauty-care",
        "home-trades",
        "fitness-wellness",
        "professional-services",
        "essential",
    ]
    assert body["siteTemplates"]["defaultByStyle"]["luxury"] == "beauty-care"
    assert body["siteTemplates"]["defaultByStyle"]["modern"] == "home-trades"
