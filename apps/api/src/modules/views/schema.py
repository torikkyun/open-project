from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.modules.tasks.schema import TaskPriority

ViewType = Literal["list", "board", "timeline", "calendar"]
DueFilter = Literal["overdue", "today", "week", "none"]


class ViewFilters(BaseModel):
    model_config = ConfigDict(extra="forbid")

    q: str | None = Field(default=None, max_length=200)
    status_ids: list[UUID] = Field(default_factory=list)
    label_ids: list[UUID] = Field(default_factory=list)
    assignee_ids: list[UUID] = Field(default_factory=list)
    unassigned: bool = False
    priorities: list[TaskPriority] = Field(default_factory=list)
    due: DueFilter | None = None
    due_from: datetime | None = None
    due_to: datetime | None = None
    include_archived: bool = False

    @field_validator("q")
    @classmethod
    def normalize_q(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        return value or None


class ProjectViewCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    view_type: ViewType = "list"
    filters: ViewFilters = Field(default_factory=ViewFilters)
    is_private: bool = False
    position: float | None = None

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Tên view không được để trống")
        return value


class ProjectViewUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    view_type: ViewType | None = None
    filters: ViewFilters | None = None
    position: float | None = None

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("Tên view không được để trống")
        return value

    @model_validator(mode="after")
    def require_field(self) -> "ProjectViewUpdate":
        if not self.model_fields_set:
            raise ValueError("Cần ít nhất một trường để cập nhật")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Trường cập nhật không được là null")
        return self


class ProjectViewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    created_by: UUID
    name: str
    view_type: ViewType
    filters: ViewFilters
    is_private: bool
    position: float
    created_at: datetime
    updated_at: datetime
