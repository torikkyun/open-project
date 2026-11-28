from urllib.parse import parse_qs, urlparse


async def test_invite_token_invalid_after_new_reset_request(auth_client):
    _, client = await auth_client("admin-reset@example.com", role="admin")
    invited = await client.post(
        "/api/v1/users",
        json={"email": "invitee-reset@example.com", "full_name": "Invitee"},
    )
    assert invited.status_code == 201, invited.text
    stale_token = parse_qs(urlparse(invited.json()["reset_url"]).query)["token"][0]

    requested = await client.post(
        "/api/v1/auth/password-reset",
        json={"email": "invitee-reset@example.com"},
    )
    assert requested.status_code == 204, requested.text

    stale = await client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": stale_token, "password": "MatKhauMoi@123"},
    )
    assert stale.status_code == 400, stale.text
