import pytest

from tests.helpers import create_user

pytestmark = pytest.mark.e2e

ACCESS_COOKIE = "open-project-access"
REFRESH_COOKIE = "open-project-refresh"


def cookie_header(response, name: str) -> str:
    return next(
        header
        for header in response.headers.get_list("set-cookie")
        if header.startswith(f"{name}=")
    )


async def test_login_refresh_logout_over_http(e2e_client):
    user = await create_user("e2e-auth@example.com")

    login = await e2e_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "Test@12345678"},
    )
    assert login.status_code == 204, login.text
    access = cookie_header(login, ACCESS_COOKIE)
    refresh = cookie_header(login, REFRESH_COOKIE)
    assert "httponly" in access.lower()
    assert "samesite=lax" in access.lower()
    assert "path=/api/v1/auth" in refresh.lower()

    me = await e2e_client.get("/api/v1/users/me")
    assert me.status_code == 200, me.text
    assert me.json()["email"] == "e2e-auth@example.com"

    old_refresh = e2e_client.cookies.get(REFRESH_COOKIE)
    refreshed = await e2e_client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 204, refreshed.text
    new_refresh = e2e_client.cookies.get(REFRESH_COOKIE)
    assert new_refresh and new_refresh != old_refresh

    e2e_client.cookies.set(REFRESH_COOKIE, old_refresh, path="/api/v1/auth")
    reuse = await e2e_client.post("/api/v1/auth/refresh")
    assert reuse.status_code == 401

    relogin = await e2e_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "Test@12345678"},
    )
    assert relogin.status_code == 204

    logout = await e2e_client.post("/api/v1/auth/logout")
    assert logout.status_code == 204
    assert e2e_client.cookies.get(ACCESS_COOKIE) is None
    assert (await e2e_client.get("/api/v1/users/me")).status_code == 401
