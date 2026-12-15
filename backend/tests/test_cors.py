def test_cors_preflight_allows_localhost_3001(client):
    response = client.options(
        "/v1/sites/validate",
        headers={
            "Origin": "http://localhost:3001",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,authorization",
        },
    )
    assert response.status_code in (200, 204)
    assert response.headers.get("access-control-allow-origin") == (
        "http://localhost:3001"
    )
