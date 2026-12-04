from datetime import datetime
from uuid import UUID

from sqlmodel import SQLModel


class ProjectRead(SQLModel):
    id: UUID
    name: str
    slug: str
    owner_id: UUID
    owner_email: str
    storage_quota_mb: int | None
    member_count: int
    created_at: datetime
    archived_at: datetime | None


class ProjectStats(SQLModel):
    total: int
    active: int
    archived: int
    memberships: int
    avg_members_per_project: float
