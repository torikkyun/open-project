import re
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    project_key: str = Field(
        min_length=2, max_length=10, pattern=r"^[A-Za-z][A-Za-z0-9]*$"
    )
    description: str | None = None

    @field_validator("project_key")
    @classmethod
    def normalize_project_key(cls, value: str) -> str:
        return value.upper()

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Tên dự án không được để trống")
        return value


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = None
    github_repo: str | None = Field(default=None, max_length=140)
    github_webhook_secret: str | None = Field(default=None, max_length=80)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("Tên dự án không được để trống")
        return value

    @field_validator("github_repo")
    @classmethod
    def normalize_github_repo(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip().lower()
        if not value:
            return None
        if not re.fullmatch(r"[\w.-]+/[\w.-]+", value):
            raise ValueError("Repository phải có dạng chủ-sở-hữu/tên-repo")
        return value

    @field_validator("github_webhook_secret")
    @classmethod
    def normalize_webhook_secret(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            return None
        if len(value) < 20:
            raise ValueError("Webhook secret phải có ít nhất 20 ký tự")
        return value


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    project_key: str
    description: str | None
    owner_id: UUID
    github_repo: str | None
    github_webhook_enabled: bool
    created_at: datetime
    updated_at: datetime


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    project_key: str


class MemberCreate(BaseModel):
    user_id: UUID
