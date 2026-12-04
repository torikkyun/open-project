from datetime import datetime
from uuid import UUID

from sqlmodel import SQLModel


class AuditRead(SQLModel):
    id: UUID
    actor_id: UUID | None
    actor_email: str | None
    action: str
    entity_type: str
    entity_id: str
    meta: dict
    ip: str
    created_at: datetime
