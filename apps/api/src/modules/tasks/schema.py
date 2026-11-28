from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.modules.labels.schema import LabelRead
from src.modules.projects.schema import ProjectSummary
from src.modules.users.schema import UserRead

TaskPriority = Literal["none", "low", "medium", "high", "highest"]
DueFilter = Literal["overdue", "today", "week", "none"]
LinkKind = Literal["blocks", "relates", "duplicates"]


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    parent_task_id: UUID | None
    task_number: int
    title: str
    description: str | None
    status_id: UUID
    status: str
    priority: TaskPriority
    start_at: datetime | None
    due_at: datetime | None
    assignee_id: UUID | None
    reporter_id: UUID
    position: float
    created_by: UUID
    archived_at: datetime | None
    labels: list[LabelRead]
    created_at: datetime
    updated_at: datetime


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    status_id: UUID | None = None
    priority: TaskPriority = "none"
    start_at: datetime | None = None
    due_at: datetime | None = None
    assignee_id: UUID | None = None
    reporter_id: UUID | None = None
    parent_task_id: UUID | None = None
    label_ids: list[UUID] = Field(default_factory=list)

    @field_validator("title")
    @classmethod
    def normalize_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Tiêu đề công việc không được để trống")
        return value


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    status_id: UUID | None = None
    priority: TaskPriority | None = None
    start_at: datetime | None = None
    due_at: datetime | None = None
    assignee_id: UUID | None = None
    reporter_id: UUID | None = None
    label_ids: list[UUID] | None = None

    @field_validator("title")
    @classmethod
    def normalize_title(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Tiêu đề công việc không được để trống")
        return value


class TaskReorder(BaseModel):
    parent_task_id: UUID | None = None
    task_ids: list[UUID] = Field(min_length=1)

    @field_validator("task_ids")
    @classmethod
    def unique_task_ids(cls, value: list[UUID]) -> list[UUID]:
        if len(value) != len(set(value)):
            raise ValueError("Danh sách công việc có mã trùng lặp")
        return value


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=10_000)
    reply_to_id: UUID | None = None

    @field_validator("body")
    @classmethod
    def normalize_body(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Bình luận không được để trống")
        return value


class CommentUpdate(BaseModel):
    body: str = Field(min_length=1, max_length=10_000)

    @field_validator("body")
    @classmethod
    def normalize_body(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Bình luận không được để trống")
        return value


class CommentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    author_id: UUID
    body: str
    reply_to_id: UUID | None
    edited_at: datetime | None
    created_at: datetime


class AttachmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    comment_id: UUID | None
    uploader_id: UUID
    original_name: str
    content_type: str
    size_bytes: int
    created_at: datetime


class TaskSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_number: int
    title: str
    status_id: UUID
    status: str
    priority: str
    assignee_id: UUID | None
    due_at: datetime | None


class MyTaskRead(TaskRead):
    project: ProjectSummary


class TaskLinkCreate(BaseModel):
    target_task_id: UUID
    kind: LinkKind


class TaskLinkRead(BaseModel):
    id: UUID
    source_task_id: UUID
    target_task_id: UUID
    kind: LinkKind
    direction: Literal["outgoing", "incoming"]
    task: TaskSummary
    created_at: datetime


class ChecklistItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    checklist_id: UUID
    content: str
    done: bool
    position: float


class ChecklistRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    title: str
    position: float
    items: list[ChecklistItemRead]
    created_at: datetime


class ChecklistCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def normalize_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Tiêu đề checklist không được để trống")
        return value


class ChecklistUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=200)

    @field_validator("title")
    @classmethod
    def normalize_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Tiêu đề checklist không được để trống")
        return value


class ChecklistItemCreate(BaseModel):
    content: str = Field(min_length=1, max_length=500)

    @field_validator("content")
    @classmethod
    def normalize_content(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Nội dung mục không được để trống")
        return value


class ChecklistItemUpdate(BaseModel):
    content: str | None = Field(default=None, min_length=1, max_length=500)
    done: bool | None = None
    position: float | None = None

    @field_validator("content")
    @classmethod
    def normalize_content(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("Nội dung mục không được để trống")
        return value

    @model_validator(mode="after")
    def reject_null_fields(self) -> "ChecklistItemUpdate":
        if not self.model_fields_set:
            raise ValueError("Cần ít nhất một trường để cập nhật")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Trường cập nhật không được là null")
        return self


class TaskEventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    task_id: UUID
    actor: UserRead
    kind: str
    payload: dict
    created_at: datetime


class TaskFeedItem(BaseModel):
    id: UUID
    type: Literal["comment", "event"]
    task_id: UUID
    actor: UserRead
    created_at: datetime
    comment: CommentRead | None = None
    event: TaskEventRead | None = None


class WatcherRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user: UserRead
    subscribed: bool
    created_at: datetime


class WatcherUpdate(BaseModel):
    subscribed: bool
