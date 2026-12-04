from uuid import UUID

from sqlmodel import SQLModel


class RoleRead(SQLModel):
    id: UUID
    key: str
    name: str
    description: str
    permissions: list[str]
    is_system: bool


class RoleIn(SQLModel):
    key: str
    name: str
    description: str = ""
    permissions: list[str] = []


class RoleUpdate(SQLModel):
    name: str | None = None
    description: str | None = None
    permissions: list[str] | None = None
