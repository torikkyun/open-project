from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi import status as http_status

from src.modules.projects.schema import ProjectUpdate
from src.modules.statuses.service import slugify
from src.modules.tasks.events import change_payload
from src.modules.tasks.service import ensure_due_within_parent
from src.modules.users.models import User
from src.modules.users.service import default_avatar_url, require_admin
from src.modules.views.models import ProjectView
from src.modules.views.service import can_manage


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("Đang làm", "ang_lam"),
        ("Cần làm", "can_lam"),
        ("  ", "status"),
        ("A/B C", "a_b_c"),
        ("a" * 60, "a" * 40),
    ],
)
def test_slugify(value, expected):
    assert slugify(value) == expected


def test_project_update_github_secret_bounds():
    # Bảo vệ hợp đồng schema: secret quá ngắn không được chấp nhận.
    with pytest.raises(Exception):
        ProjectUpdate(github_webhook_secret="s" * 19)


def test_ensure_due_within_parent():
    parent_due = datetime(2026, 1, 10, tzinfo=UTC)

    assert ensure_due_within_parent(None, datetime.now(UTC)) is None
    assert ensure_due_within_parent(parent_due, None) is None
    assert ensure_due_within_parent(parent_due, parent_due) is None

    with pytest.raises(HTTPException) as error:
        ensure_due_within_parent(parent_due, parent_due + timedelta(seconds=1))
    assert error.value.status_code == http_status.HTTP_422_UNPROCESSABLE_CONTENT


def test_change_payload_stringifies_values():
    user_id = uuid4()
    moment = datetime(2026, 1, 1, tzinfo=UTC)

    payload = change_payload(old=user_id, new=moment, subject="due_at")
    assert payload == {
        "from": str(user_id),
        "to": str(moment),
        "subject": "due_at",
    }
    assert change_payload() == {"from": None, "to": None, "subject": None}


def test_default_avatar_url_encodes_email():
    url = default_avatar_url("an@example.com")
    assert url.startswith("https://api.dicebear.com/9.x/initials/svg?seed=")
    assert "an%40example.com" in url


def test_require_admin():
    require_admin(User(role="admin"))
    with pytest.raises(HTTPException) as error:
        require_admin(User(role="employee"))
    assert error.value.status_code == http_status.HTTP_403_FORBIDDEN


def test_can_manage_views():
    creator = uuid4()
    owner = uuid4()
    private = ProjectView(is_private=True, created_by=creator)
    shared = ProjectView(is_private=False, created_by=creator)

    assert can_manage(private, creator, is_owner=False) is True
    assert can_manage(private, owner, is_owner=True) is False
    assert can_manage(shared, creator, is_owner=False) is True
    assert can_manage(shared, owner, is_owner=True) is True
    assert can_manage(shared, uuid4(), is_owner=False) is False
