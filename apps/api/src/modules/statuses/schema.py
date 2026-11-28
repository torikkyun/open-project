from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

StatusCategory = Literal["backlog", "unstarted", "started", "completed", "canceled"]
StatusColor = str


def _normalize_name(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("Tên trạng thái không được để trống")
    return value


class ProjectStatusCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    category: StatusCategory
    color: StatusColor = Field(default="#6b7280", max_length=20)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        return _normalize_name(value)


class ProjectStatusUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    category: StatusCategory | None = None
    color: StatusColor | None = Field(default=None, max_length=20)
    position: float | None = None

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str | None) -> str | None:
        return None if value is None else _normalize_name(value)

    @model_validator(mode="after")
    def require_field(self) -> "ProjectStatusUpdate":
        if not self.model_fields_set:
            raise ValueError("Cần ít nhất một trường để cập nhật")
        if any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Trường cập nhật không được là null")
        return self


class ProjectStatusReorder(BaseModel):
    ordered_ids: list[UUID] = Field(min_length=1)

    @field_validator("ordered_ids")
    @classmethod
    def unique_ids(cls, value: list[UUID]) -> list[UUID]:
        if len(value) != len(set(value)):
            raise ValueError("Danh sách trạng thái có mã trùng lặp")
        return value


class ProjectStatusRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    key: str
    name: str
    color: str
    category: StatusCategory
    position: float
    created_at: datetime
