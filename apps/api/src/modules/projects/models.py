from datetime import datetime
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel

from src.modules.users.models import utcnow


class Project(SQLModel, table=True):
    __tablename__ = "project"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str
    slug: str = Field(unique=True, index=True)
    owner_id: UUID = Field(foreign_key="app_user.id", index=True)
    storage_quota_mb: int | None = None
    created_at: datetime = Field(default_factory=utcnow)
    archived_at: datetime | None = None


class ProjectMember(SQLModel, table=True):
    __tablename__ = "project_member"

    project_id: UUID = Field(foreign_key="project.id", primary_key=True)
    user_id: UUID = Field(foreign_key="app_user.id", primary_key=True)
    role_template_id: UUID = Field(foreign_key="role_template.id", index=True)
    joined_at: datetime = Field(default_factory=utcnow)
