from uuid import uuid4

import pytest
from pydantic import ValidationError

from src.modules.auth.schema import (
    LoginRequest,
    PasswordResetConfirm,
    PasswordResetRequest,
)
from src.modules.labels.schema import LabelCreate, LabelUpdate
from src.modules.projects.schema import ProjectCreate, ProjectUpdate
from src.modules.statuses.schema import (
    ProjectStatusCreate,
    ProjectStatusReorder,
    ProjectStatusUpdate,
)
from src.modules.tasks.schema import (
    ChecklistCreate,
    ChecklistItemUpdate,
    CommentCreate,
    TaskCreate,
    TaskReorder,
    TaskUpdate,
)
from src.modules.users.schema import ApiTokenCreate, UserCreate, UserUpdate
from src.modules.views.schema import ProjectViewCreate, ProjectViewUpdate, ViewFilters


def test_user_create_normalizes_and_validates():
    user = UserCreate(email="User@Example.COM", full_name="  An  ")
    assert str(user.email) == "user@example.com"
    assert user.full_name == "An"

    with pytest.raises(ValidationError):
        UserCreate(email="khong-phai-email", full_name="An")
    with pytest.raises(ValidationError):
        UserCreate(email="a@example.com", full_name="   ")


def test_user_update_rejects_empty_and_null():
    assert UserUpdate(role="admin").role == "admin"
    with pytest.raises(ValidationError):
        UserUpdate()
    with pytest.raises(ValidationError):
        UserUpdate(full_name=None)


def test_project_create_normalizes_key_and_name():
    project = ProjectCreate(name="  Dự án  ", project_key="ab")
    assert project.name == "Dự án"
    assert project.project_key == "AB"

    for key in ("1a", "a", "ABCDEFGHIJK"):
        with pytest.raises(ValidationError):
            ProjectCreate(name="Dự án", project_key=key)
    with pytest.raises(ValidationError):
        ProjectCreate(name="   ", project_key="AB")


def test_project_update_github_fields():
    update = ProjectUpdate(github_repo="  Owner/Repo  ", github_webhook_secret="s" * 20)
    assert update.github_repo == "owner/repo"

    assert ProjectUpdate(github_repo="   ").github_repo is None
    assert ProjectUpdate(github_webhook_secret="   ").github_webhook_secret is None
    with pytest.raises(ValidationError):
        ProjectUpdate(github_repo="khong-hop-le")
    with pytest.raises(ValidationError):
        ProjectUpdate(github_webhook_secret="s" * 19)


def test_task_create_and_update_validators():
    task = TaskCreate(title="  Việc  ")
    assert task.title == "Việc"
    assert task.priority == "none"

    with pytest.raises(ValidationError):
        TaskCreate(title="   ")
    with pytest.raises(ValidationError):
        TaskCreate(title="Việc", priority="urgent")
    with pytest.raises(ValidationError):
        TaskUpdate(title="   ")

    assert TaskUpdate().model_fields_set == set()


def test_task_reorder_rejects_duplicates_and_empty():
    task_id = uuid4()
    reorder = TaskReorder(task_ids=[task_id])
    assert reorder.task_ids == [task_id]

    with pytest.raises(ValidationError):
        TaskReorder(task_ids=[])
    with pytest.raises(ValidationError):
        TaskReorder(task_ids=[task_id, task_id])


def test_comment_and_checklist_validators():
    assert CommentCreate(body="  Nội dung  ").body == "Nội dung"
    with pytest.raises(ValidationError):
        CommentCreate(body="   ")
    with pytest.raises(ValidationError):
        CommentCreate(body="x" * 10_001)

    assert ChecklistCreate(title="  Checklist  ").title == "Checklist"
    with pytest.raises(ValidationError):
        ChecklistItemUpdate()
    with pytest.raises(ValidationError):
        ChecklistItemUpdate(done=None)
    assert ChecklistItemUpdate(done=True).done is True


def test_status_validators_and_reorder():
    status = ProjectStatusCreate(name="  Đang làm  ", category="started")
    assert status.name == "Đang làm"
    with pytest.raises(ValidationError):
        ProjectStatusCreate(name="A", category="khong-hop-le")
    with pytest.raises(ValidationError):
        ProjectStatusUpdate()
    with pytest.raises(ValidationError):
        ProjectStatusUpdate(color=None)

    status_id = uuid4()
    assert ProjectStatusReorder(ordered_ids=[status_id]).ordered_ids == [status_id]
    with pytest.raises(ValidationError):
        ProjectStatusReorder(ordered_ids=[])
    with pytest.raises(ValidationError):
        ProjectStatusReorder(ordered_ids=[status_id, status_id])


def test_label_validators():
    assert LabelCreate(name="  bug  ").name == "bug"
    with pytest.raises(ValidationError):
        LabelUpdate()
    with pytest.raises(ValidationError):
        LabelUpdate(color=None)


def test_view_filters_and_update():
    filters = ViewFilters(q="   ", due="today", priorities=["high"])
    assert filters.q is None
    assert filters.due == "today"

    with pytest.raises(ValidationError):
        ViewFilters(khong_ton_tai=True)
    with pytest.raises(ValidationError):
        ViewFilters(due="khong-hop-le")

    view = ProjectViewCreate(name="  View  ", view_type="board")
    assert view.name == "View"
    with pytest.raises(ValidationError):
        ProjectViewCreate(name="V", view_type="khong-hop-le")
    with pytest.raises(ValidationError):
        ProjectViewUpdate()
    with pytest.raises(ValidationError):
        ProjectViewUpdate(position=None)


def test_auth_and_token_schema_bounds():
    with pytest.raises(ValidationError):
        LoginRequest(email="khong-phai-email", password="x")
    with pytest.raises(ValidationError):
        PasswordResetRequest(email="khong-phai-email")
    with pytest.raises(ValidationError):
        PasswordResetConfirm(token="ngan", password="x" * 12)
    with pytest.raises(ValidationError):
        PasswordResetConfirm(token="x" * 16, password="ngan")

    assert ApiTokenCreate(name="  token  ").name == "token"
    with pytest.raises(ValidationError):
        ApiTokenCreate(name="   ")
