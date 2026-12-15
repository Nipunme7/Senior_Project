from ai.prompts import build_generation_prompt, resolve_requested_sections


def test_resolve_sections_defaults_and_forces_bookends():
    # No selection → full default template recipe (auto-detail).
    assert resolve_requested_sections(None) == [
        "navbar",
        "hero",
        "about",
        "services",
        "gallery",
        "testimonials",
        "cta",
        "contact",
        "footer",
    ]
    # Selection intersects recipe; hero is forced; footer stays opt-in.
    # Extras (pricing) keep recipe order and sit before a selected footer.
    assert resolve_requested_sections(
        ["pricing", "gallery"],
        template_id="auto-detail",
    ) == [
        "hero",
        "gallery",
        "pricing",
    ]
    assert resolve_requested_sections(
        ["footer", "hero", "cta", "bogus"],
        template_id="professional-services",
    ) == [
        "hero",
        "cta",
        "footer",
    ]
    assert resolve_requested_sections(
        ["navbar", "about", "contact"],
        template_id="auto-detail",
    ) == [
        "navbar",
        "hero",
        "about",
        "contact",
    ]


def test_prompt_includes_selected_sections_and_inspiration():
    prompt = build_generation_prompt(
        business_name="Elite Cuts",
        business_type="barbershop",
        description="Local barber",
        services=["Haircut"],
        contact={"phone": "555"},
        style="luxury",
        template_id="auto-detail",
        media=[{"id": "m1", "description": "shop"}],
        sections=["hero", "pricing", "gallery", "footer"],
        inspiration_hint="Dark refined service look",
    )
    assert "Exactly 4 sections, in this order: hero, gallery, pricing, footer." in prompt
    assert 'Use site template "auto-detail"' in prompt
    assert "Visual inspiration: Dark refined service look" in prompt
    assert "Style: luxury" in prompt
    assert "m1" in prompt
    assert 'siteName MUST be exactly "Elite Cuts"' in prompt
    assert "elevate" in prompt  # banned-word guidance present
