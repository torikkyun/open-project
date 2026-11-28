from datetime import UTC, datetime, timedelta

from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from src.infra.security import hash_reset_token
from src.infra.settings import settings
from src.main import app
from src.modules.auth.models import PasswordResetToken, RefreshSession
from src.modules.users.models import User
from tests.helpers import DEFAULT_PASSWORD, create_api_token, create_user, login

ACCESS_COOKIE = "open-project-access"
REFRESH_COOKIE = "open-project-refresh"


def cookie_header(response, name: str) -> str:
    return next(
        header
        for header in response.headers.get_list("set-cookie")
        if header.startswith(f"{name}=")
    )


async def test_login_sets_cookies_and_generic_errors(client):
    user = await create_user("owner-login@example.com")
    response = await login(client, user.email)

    access = cookie_header(response, ACCESS_COOKIE)
    refresh = cookie_header(response, REFRESH_COOKIE)
    assert "httponly" in access.lower()
    assert "samesite=lax" in access.lower()
    assert "secure" not in access.lower()
    assert "max-age=3600" in access.lower()
    assert "path=/api/v1/auth" in refresh.lower()
    assert client.cookies.get(ACCESS_COOKIE)

    me = await client.get("/api/v1/users/me")
    assert me.status_code == 200, me.text
    assert me.json()["email"] == "owner-login@example.com"

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as anonymous:
        unknown = await anonymous.post(
            "/api/v1/auth/login",
            json={"email": "missing@example.com", "password": DEFAULT_PASSWORD},
        )
        wrong = await anonymous.post(
            "/api/v1/auth/login",
            json={"email": user.email, "password": "sai-mat-khau"},
        )

    assert unknown.status_code == 401
    assert wrong.status_code == 401
    assert unknown.json()["detail"] == wrong.json()["detail"]


async def test_inactive_user_cannot_login(client, db_session):
    user = await create_user("inactive-login@example.com")
    stored = await db_session.get(User, user.id)
    stored.is_active = False
    await db_session.commit()

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": DEFAULT_PASSWORD},
    )
    assert response.status_code == 401


async def test_expired_access_cookie_is_rejected(client, monkeypatch):
    user = await create_user("expired-login@example.com")
    monkeypatch.setattr(settings, "auth_token_expire_minutes", -1)

    await login(client, user.email)
    response = await client.get("/api/v1/users/me")
    assert response.status_code == 401


async def test_refresh_rotation_and_reuse_revokes_all(auth_client, db_session):
    user, client = await auth_client("owner-refresh@example.com")
    old_refresh = client.cookies.get(REFRESH_COOKIE)
    assert old_refresh

    refreshed = await client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 204, refreshed.text
    new_refresh = client.cookies.get(REFRESH_COOKIE)
    assert new_refresh and new_refresh != old_refresh

    client.cookies.set(REFRESH_COOKIE, old_refresh, path="/api/v1/auth")
    reuse = await client.post("/api/v1/auth/refresh")
    assert reuse.status_code == 401

    sessions = (
        await db_session.scalars(
            select(RefreshSession).where(RefreshSession.user_id == user.id)
        )
    ).all()
    assert sessions
    assert all(session.revoked_at is not None for session in sessions)

    client.cookies.set(REFRESH_COOKIE, new_refresh, path="/api/v1/auth")
    assert (await client.post("/api/v1/auth/refresh")).status_code == 401


async def test_logout_revokes_refresh_and_clears_cookies(auth_client, db_session):
    user, client = await auth_client("owner-logout@example.com")
    refresh = client.cookies.get(REFRESH_COOKIE)

    logout = await client.post("/api/v1/auth/logout")
    assert logout.status_code == 204
    assert client.cookies.get(ACCESS_COOKIE) is None
    assert client.cookies.get(REFRESH_COOKIE) is None

    client.cookies.set(REFRESH_COOKIE, refresh, path="/api/v1/auth")
    assert (await client.post("/api/v1/auth/refresh")).status_code == 401
    assert (await client.get("/api/v1/users/me")).status_code == 401

    session = await db_session.scalar(
        select(RefreshSession).where(RefreshSession.user_id == user.id)
    )
    assert session is not None
    assert session.revoked_at is not None


async def test_mcp_requires_bearer_token_not_cookie(auth_client):
    _, client = await auth_client("owner-mcp-auth@example.com")
    token = await create_api_token(client)

    cookie_only = await client.post(
        "/api/v1/mcp", json={"jsonrpc": "2.0", "id": 1, "method": "initialize"}
    )
    assert cookie_only.status_code == 401

    with_bearer = await client.post(
        "/api/v1/mcp",
        json={"jsonrpc": "2.0", "id": 1, "method": "initialize"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert with_bearer.status_code == 200, with_bearer.text

    invalid = await client.post(
        "/api/v1/mcp",
        json={"jsonrpc": "2.0", "id": 1, "method": "initialize"},
        headers={"Authorization": "Bearer khong-hop-le"},
    )
    assert invalid.status_code == 401


async def test_password_reset_flow_revokes_sessions_and_is_single_use(
    auth_client, client, db_session, outbox
):
    user, _ = await auth_client("owner-reset-flow@example.com")

    requested = await client.post(
        "/api/v1/auth/password-reset", json={"email": user.email}
    )
    assert requested.status_code == 204
    assert len(outbox) == 1
    token = outbox[0]["token"]

    confirmed = await client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": token, "password": "MatKhauMoi@123"},
    )
    assert confirmed.status_code == 204, confirmed.text

    sessions = (
        await db_session.scalars(
            select(RefreshSession).where(RefreshSession.user_id == user.id)
        )
    ).all()
    assert sessions
    assert all(session.revoked_at is not None for session in sessions)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as anonymous:
        old_password = await anonymous.post(
            "/api/v1/auth/login",
            json={"email": user.email, "password": DEFAULT_PASSWORD},
        )
        new_password = await anonymous.post(
            "/api/v1/auth/login",
            json={"email": user.email, "password": "MatKhauMoi@123"},
        )
    assert old_password.status_code == 401
    assert new_password.status_code == 204

    reuse = await client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": token, "password": "MatKhauKhac@123"},
    )
    assert reuse.status_code == 400


async def test_password_reset_unknown_email_does_not_send(client, outbox):
    response = await client.post(
        "/api/v1/auth/password-reset", json={"email": "nobody@example.com"}
    )
    assert response.status_code == 204
    assert outbox == []


async def test_password_reset_expired_token_is_rejected(
    auth_client, client, db_session, outbox
):
    user, _ = await auth_client("owner-reset-expired@example.com")
    await client.post("/api/v1/auth/password-reset", json={"email": user.email})
    token = outbox[0]["token"]

    record = await db_session.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.token_hash == hash_reset_token(token)
        )
    )
    assert record is not None
    record.expires_at = datetime.now(UTC) - timedelta(minutes=1)
    await db_session.commit()

    response = await client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": token, "password": "MatKhauMoi@123"},
    )
    assert response.status_code == 400
