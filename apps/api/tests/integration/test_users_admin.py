from httpx import ASGITransport, AsyncClient

from src.main import app
from tests.helpers import create_project


async def test_current_user_profile_and_avatar(auth_client):
    user, client = await auth_client("me-profile@example.com", full_name="Tên cũ")

    me = await client.get("/api/v1/users/me")
    assert me.status_code == 200, me.text
    assert me.json()["email"] == "me-profile@example.com"
    assert me.json()["role"] == "employee"

    updated = await client.patch("/api/v1/users/me", data={"full_name": "  Tên mới  "})
    assert updated.status_code == 200, updated.text
    assert updated.json()["full_name"] == "Tên mới"

    blank = await client.patch("/api/v1/users/me", data={"full_name": "   "})
    assert blank.status_code == 422

    avatar = await client.patch(
        "/api/v1/users/me",
        files={"avatar": ("me.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert avatar.status_code == 200, avatar.text
    assert avatar.json()["avatar_url"].startswith("/media/avatars/")
    served = await client.get(avatar.json()["avatar_url"])
    assert served.status_code == 200

    bad_type = await client.patch(
        "/api/v1/users/me",
        files={"avatar": ("x.exe", b"x", "application/x-msdownload")},
    )
    assert bad_type.status_code == 415


async def test_api_token_lifecycle_and_scoping(auth_client):
    _, client = await auth_client("api-token-owner@example.com")
    created = await client.post(
        "/api/v1/users/me/api-tokens", json={"name": "  build  "}
    )
    assert created.status_code == 201, created.text
    body = created.json()
    token = body["token"]
    token_id = body["item"]["id"]
    assert token.startswith("op_")
    assert body["item"]["name"] == "build"
    assert body["item"]["last_used_at"] is None

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"Authorization": f"Bearer {token}"},
    ) as api_client:
        me = await api_client.get("/api/v1/users/me")
        assert me.status_code == 200, me.text
        assert me.json()["email"] == "api-token-owner@example.com"

    listed = await client.get("/api/v1/users/me/api-tokens")
    assert listed.status_code == 200
    assert listed.json()[0]["last_used_at"] is not None

    _, other_client = await auth_client("api-token-other@example.com")
    hidden = await other_client.delete(f"/api/v1/users/me/api-tokens/{token_id}")
    assert hidden.status_code == 404

    deleted = await client.delete(f"/api/v1/users/me/api-tokens/{token_id}")
    assert deleted.status_code == 204

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"Authorization": f"Bearer {token}"},
    ) as revoked_client:
        assert (await revoked_client.get("/api/v1/users/me")).status_code == 401


async def test_admin_user_management_and_guards(admin_client, auth_client, outbox):
    admin, admin_http = admin_client
    employee, employee_http = await auth_client("employee-admin@example.com")

    assert (await employee_http.get("/api/v1/users")).status_code == 403
    forbidden_create = await employee_http.post(
        "/api/v1/users",
        json={"email": "blocked-create@example.com", "full_name": "Blocked"},
    )
    assert forbidden_create.status_code == 403

    users = await admin_http.get("/api/v1/users")
    assert users.status_code == 200, users.text
    assert {"admin@example.com", "employee-admin@example.com"} <= {
        item["email"] for item in users.json()
    }

    invited = await admin_http.post(
        "/api/v1/users",
        json={"email": "invitee-admin@example.com", "full_name": "Invitee"},
    )
    assert invited.status_code == 201, invited.text
    invite_body = invited.json()
    invitee_id = invite_body["user"]["id"]
    assert invite_body["user"]["role"] == "employee"
    assert "token=" in invite_body["reset_url"]
    assert outbox[-1]["email"] == "invitee-admin@example.com"

    duplicate = await admin_http.post(
        "/api/v1/users",
        json={"email": "INVITEE-ADMIN@example.com", "full_name": "Trùng"},
    )
    assert duplicate.status_code == 409

    promoted = await admin_http.patch(
        f"/api/v1/users/admin/{invitee_id}", json={"role": "admin"}
    )
    assert promoted.status_code == 200, promoted.text
    assert promoted.json()["role"] == "admin"

    deactivated = await admin_http.patch(
        f"/api/v1/users/admin/{employee.id}", json={"is_active": False}
    )
    assert deactivated.status_code == 200, deactivated.text
    assert deactivated.json()["is_active"] is False
    assert (await employee_http.get("/api/v1/users/me")).status_code == 401

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as anonymous:
        assert (
            await anonymous.post(
                "/api/v1/auth/login",
                json={
                    "email": "employee-admin@example.com",
                    "password": "Test@12345678",
                },
            )
        ).status_code == 401

    self_deactivate = await admin_http.patch(
        f"/api/v1/users/admin/{admin.id}", json={"is_active": False}
    )
    assert self_deactivate.status_code == 409

    demoted = await admin_http.patch(
        f"/api/v1/users/admin/{invitee_id}", json={"role": "employee"}
    )
    assert demoted.status_code == 200, demoted.text
    last_admin = await admin_http.patch(
        f"/api/v1/users/admin/{admin.id}", json={"role": "employee"}
    )
    assert last_admin.status_code == 409

    owner, owner_http = await auth_client("owner-deactivate@example.com")
    await create_project(owner_http, key="OWN")
    owner_deactivate = await admin_http.patch(
        f"/api/v1/users/admin/{owner.id}", json={"is_active": False}
    )
    assert owner_deactivate.status_code == 409

    assert (
        await admin_http.delete(f"/api/v1/users/admin/{admin.id}")
    ).status_code == 409
    assert (
        await admin_http.delete(f"/api/v1/users/admin/{owner.id}")
    ).status_code == 409
    assert (
        await admin_http.delete(f"/api/v1/users/admin/{invitee_id}")
    ).status_code == 204
