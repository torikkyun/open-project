from datetime import datetime
from uuid import UUID

from sqlmodel import SQLModel

from src.modules.users.models import AppRole


class UserRead(SQLModel):
    id: UUID
    email: str
    full_name: str
    app_role: AppRole
    is_active: bool
    created_at: datetime
    project_count: int = 0


class UserAdminUpdate(SQLModel):
    is_active: bool | None = None
    app_role: AppRole | None = None


class UserProjectRead(SQLModel):
    project_id: UUID
    project_name: str
    role_template_id: UUID
    role_key: str
    role_name: str
    joined_at: datetime


class MembershipIn(SQLModel):
    role_template_id: UUID
