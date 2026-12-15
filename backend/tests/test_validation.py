from conftest import MINIMAL_CONFIG
from schemas.website_config import WebsiteConfig


def test_validate_accepts_valid_config(client):
    response = client.post("/v1/sites/validate", json={"config": MINIMAL_CONFIG})
    assert response.status_code == 200
    body = response.json()
    assert body["valid"] is True
    assert body["sectionCount"] == 1
    assert body["sectionTypes"] == ["hero"]


def test_validate_rejects_unknown_section_type(client):
    bad = {
        **MINIMAL_CONFIG,
        "sections": [
            {
                "id": "x",
                "type": "not-real",
                "variant": "cards",
                "props": {},
            }
        ],
    }
    response = client.post("/v1/sites/validate", json={"config": bad})
    assert response.status_code == 422


def test_validate_rejects_invalid_variant_for_type(client):
    bad = {
        **MINIMAL_CONFIG,
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "cards",
                "props": {"headline": "Nope"},
            }
        ],
    }
    response = client.post("/v1/sites/validate", json={"config": bad})
    assert response.status_code == 422


def test_validate_rejects_duplicate_section_ids(client):
    bad = {
        **MINIMAL_CONFIG,
        "sections": [
            {
                "id": "hero_01",
                "type": "hero",
                "variant": "centered",
                "props": {"headline": "One"},
            },
            {
                "id": "hero_01",
                "type": "about",
                "variant": "text-only",
                "props": {"body": "Two"},
            },
        ],
    }
    response = client.post("/v1/sites/validate", json={"config": bad})
    assert response.status_code == 422
    assert "Duplicate section id" in response.json()["detail"]


def test_validate_accepts_about_title_paragraphs_and_image_size(client):
    payload = {
        **MINIMAL_CONFIG,
        "sections": [
            {
                "id": "about_01",
                "type": "about",
                "variant": "image-right",
                "props": {
                    "heading": "Our Story",
                    "subheading": "Welcome.",
                    "titleText": "Est. 1994",
                    "titleSize": 4,
                    "body": "We farm the hills.\n\nCome sit on the patio.",
                    "paragraphs": ["We farm the hills.", "Come sit on the patio."],
                    "contentBlocks": [
                        {"kind": "paragraph", "text": "We farm the hills.", "align": "left", "size": 5},
                        {"kind": "button", "text": "Visit", "href": "#contact_01", "style": "solid"},
                    ],
                    "bodySize": 5,
                    "imageSize": 8,
                    "imageOffsetX": 20,
                    "imageOffsetY": 70,
                    "headingAlign": "center",
                    "bodyAlign": "left",
                    "sectionHeight": 2,
                },
            }
        ],
    }
    response = client.post("/v1/sites/validate", json={"config": payload})
    assert response.status_code == 200
    assert response.json()["valid"] is True
    parsed = WebsiteConfig.model_validate(payload)
    about = parsed.sections[0].props
    assert about.titleText == "Est. 1994"
    assert about.paragraphs == ["We farm the hills.", "Come sit on the patio."]
    assert about.contentBlocks is not None
    assert about.contentBlocks[1].kind == "button"
    assert about.contentBlocks[1].href == "#contact_01"
    assert about.imageSize == 8
    assert about.headingAlign == "center"
    assert about.bodyAlign == "left"
    assert about.sectionHeight == 2
    assert about.imageOffsetX == 20
    assert about.imageOffsetY == 70
    assert about.bodySize == 5
    dumped = parsed.model_dump(mode="json")
    again = WebsiteConfig.model_validate(dumped)
    assert again.sections[0].props.titleText == "Est. 1994"
    assert again.sections[0].props.imageSize == 8


def test_validate_rejects_empty_sections(client):
    bad = {**MINIMAL_CONFIG, "sections": []}
    response = client.post("/v1/sites/validate", json={"config": bad})
    assert response.status_code == 422


def test_validate_keeps_owner_brief(client):
    payload = {
        **MINIMAL_CONFIG,
        "ownerBrief": {
            "businessType": "Winery",
            "description": "Tasting room on the lake",
            "phone": "555-0100",
        },
    }
    response = client.post("/v1/sites/validate", json={"config": payload})
    assert response.status_code == 200
    parsed = WebsiteConfig.model_validate(payload)
    assert parsed.ownerBrief is not None
    assert parsed.ownerBrief.businessType == "Winery"
    dumped = parsed.model_dump(mode="json")
    again = WebsiteConfig.model_validate(dumped)
    assert again.ownerBrief is not None
    assert again.ownerBrief.description == "Tasting room on the lake"
