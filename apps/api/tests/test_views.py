from uuid import UUID

from tests.helpers import add_member, create_project


async def test_view_shared_private_permissions_and_filters(auth_client):
    owner, client = await auth_client("owner-view@example.com", full_name="Owner")
    member, member_client = await auth_client(
        "member-view@example.com", full_name="Member"
    )
    project = await create_project(client, key="VIEW")
    await add_member(client, UUID(project["id"]), member.id)

    shared = await client.post(
        f"/api/v1/projects/{project['id']}/views",
        json={
            "name": "Tất cả",
            "view_type": "board",
            "filters": {"priorities": ["high"]},
        },
    )
    assert shared.status_code == 201, shared.text
    shared_view = shared.json()
    assert shared_view["filters"]["priorities"] == ["high"]

    private = await member_client.post(
        f"/api/v1/projects/{project['id']}/views",
        json={"name": "Riêng", "view_type": "list", "is_private": True},
    )
    assert private.status_code == 201, private.text
    private_view = private.json()

    owner_list = await client.get(f"/api/v1/projects/{project['id']}/views")
    assert [item["name"] for item in owner_list.json()] == ["Tất cả"]

    member_list = await member_client.get(f"/api/v1/projects/{project['id']}/views")
    names = {item["name"] for item in member_list.json()}
    assert names == {"Tất cả", "Riêng"}

    owner_cannot_read_private = await client.patch(
        f"/api/v1/projects/{project['id']}/views/{private_view['id']}",
        json={"name": "Owner sửa trộm"},
    )
    assert owner_cannot_read_private.status_code == 403

    member_edit = await member_client.patch(
        f"/api/v1/projects/{project['id']}/views/{private_view['id']}",
        json={"name": "Riêng của tôi"},
    )
    assert member_edit.status_code == 200, member_edit.text

    owner_edit_shared = await client.patch(
        f"/api/v1/projects/{project['id']}/views/{shared_view['id']}",
        json={"name": "Tất cả việc"},
    )
    assert owner_edit_shared.status_code == 200, owner_edit_shared.text

    member_edit_shared = await member_client.patch(
        f"/api/v1/projects/{project['id']}/views/{shared_view['id']}",
        json={"name": "Member sửa"},
    )
    assert member_edit_shared.status_code == 403

    invalid = await client.post(
        f"/api/v1/projects/{project['id']}/views",
        json={
            "name": "Sai",
            "view_type": "board",
            "filters": {"khong_ton_tai": True},
        },
    )
    assert invalid.status_code == 422

    deleted = await member_client.delete(
        f"/api/v1/projects/{project['id']}/views/{private_view['id']}"
    )
    assert deleted.status_code == 204, deleted.text
