from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel

from src.modules.users.models import utcnow


class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_log"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    actor_id: UUID | None = Field(default=None, foreign_key="app_user.id", index=True)
    action: str = Field(index=True)
    entity_type: str = ""
    entity_id: str = ""
    meta: dict = Field(default_factory=dict, sa_column=Column(JSON))
    ip: str = ""
    created_at: datetime = Field(default_factory=utcnow, index=True)
