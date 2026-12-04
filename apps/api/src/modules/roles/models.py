from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel

from src.modules.users.models import utcnow


class RoleTemplate(SQLModel, table=True):
    """Global project role template. Projects reference it, never copy it."""

    __tablename__ = "role_template"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    key: str = Field(unique=True, index=True)
    name: str
    description: str = ""
    permissions: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    is_system: bool = False
    created_at: datetime = Field(default_factory=utcnow)
