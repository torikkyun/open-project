from uuid import UUID

from sqlmodel import select

from src.core.config import settings
from src.core.db import SessionLocal
from src.core.security import hash_password
from src.modules.projects.models import Project
from src.modules.roles.models import RoleTemplate
from src.modules.users.models import AppRole, User


def make_user(email: str, role: AppRole = AppRole.USER) -> UUID:
    with SessionLocal() as session:
        user = User(
            email=email,
            full_name="Test User",
            password_hash=hash_password("secret"),
            app_role=role,
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        return user.id


def make_project(slug: str) -> UUID:
    with SessionLocal() as session:
        owner = User(
            email=f"{slug}@example.com",
            password_hash=hash_password("secret"),
            app_role=AppRole.USER,
        )
        session.add(owner)
        session.commit()
        project = Project(name=slug.title(), slug=slug, owner_id=owner.id)
        session.add(project)
        session.commit()
        session.refresh(project)
        return project.id


def test_requires_token(client):
    assert client.get("/admin/users").status_code == 401


def test_rejects_non_superadmin(client):
    make_user("plain@example.com")
    response = client.post(
        "/auth/login", json={"email": "plain@example.com", "password": "secret"}
    )
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    assert client.get("/admin/users", headers=headers).status_code == 403


def test_bad_password(client):
    assert (
        client.post(
            "/auth/login", json={"email": settings.admin_email, "password": "nope"}
        ).status_code
        == 401
    )


def test_lock_user_and_audit(client, auth):
    user_id = make_user("locked@example.com")

    listed = client.get("/admin/users", params={"q": "locked"}, headers=auth).json()
    assert [row["email"] for row in listed] == ["locked@example.com"]

    locked = client.patch(
        f"/admin/users/{user_id}", json={"is_active": False}, headers=auth
    )
    assert locked.status_code == 200
    assert locked.json()["is_active"] is False

    blocked = client.post(
        "/auth/login", json={"email": "locked@example.com", "password": "secret"}
    )
    assert blocked.status_code == 403

    audit = client.get(
        "/admin/audit", params={"action": "user.update"}, headers=auth
    ).json()
    assert audit and audit[0]["actor_email"] == settings.admin_email


def test_role_crud_blocks_system_delete(client, auth):
    created = client.post(
        "/admin/roles",
        json={"key": "reviewer", "name": "Reviewer", "permissions": ["task.edit"]},
        headers=auth,
    )
    assert created.status_code == 201
    role_id = created.json()["id"]

    updated = client.patch(
        f"/admin/roles/{role_id}", json={"name": "Reviewer 2"}, headers=auth
    )
    assert updated.json()["name"] == "Reviewer 2"
    assert client.delete(f"/admin/roles/{role_id}", headers=auth).status_code == 204

    system_role = RoleTemplate(key="owner", name="Owner", is_system=True)
    with SessionLocal() as session:
        session.add(system_role)
        session.commit()
        session.refresh(system_role)
    assert (
        client.delete(f"/admin/roles/{system_role.id}", headers=auth).status_code == 400
    )


def test_storage_roundtrip(client, auth):
    updated = client.put(
        "/admin/storage",
        json={
            "driver": "s3",
            "allowed_mime": ["image/png"],
            "max_file_mb": 25,
            "default_quota_mb": 2048,
            "s3": {"bucket": "files"},
        },
        headers=auth,
    )
    assert updated.status_code == 200
    assert client.get("/admin/storage", headers=auth).json()["max_file_mb"] == 25


def test_membership_and_project_stats(client, auth):
    user_id = make_user("member@example.com")
    project_id = make_project("alpha")

    with SessionLocal() as session:
        role = session.scalar(select(RoleTemplate).where(RoleTemplate.key == "member"))
        role_id = role.id if role else None
    if role_id is None:
        role_id = client.post(
            "/admin/roles",
            json={"key": "member", "name": "Member", "permissions": ["task.edit"]},
            headers=auth,
        ).json()["id"]

    put = client.put(
        f"/admin/users/{user_id}/projects/{project_id}",
        json={"role_template_id": role_id},
        headers=auth,
    )
    assert put.status_code == 200, put.text
    assert put.json()["role_key"] in {"member", "reviewer"}

    projects = client.get(f"/admin/users/{user_id}/projects", headers=auth).json()
    assert [row["project_id"] for row in projects] == [str(project_id)]

    stats = client.get("/admin/projects/stats", headers=auth).json()
    assert stats["total"] >= 1 and stats["memberships"] >= 1

    assert (
        client.delete(
            f"/admin/users/{user_id}/projects/{project_id}", headers=auth
        ).status_code
        == 204
    )


def test_audit_pagination_is_validated(client, auth):
    url = "/admin/audit"

    assert client.get(url, params={"limit": 0}, headers=auth).status_code == 422
    assert client.get(url, params={"limit": 201}, headers=auth).status_code == 422
    assert client.get(url, params={"offset": -1}, headers=auth).status_code == 422

    ok = client.get(url, params={"limit": 200, "offset": 0}, headers=auth)
    assert ok.status_code == 200
    assert isinstance(ok.json(), list)
