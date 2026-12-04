from uuid import UUID

from sqlmodel import SQLModel

from src.modules.users.models import AppRole


class LoginIn(SQLModel):
    email: str
    password: str


class TokenOut(SQLModel):
    access_token: str
    token_type: str = "bearer"


class MeOut(SQLModel):
    id: UUID
    email: str
    full_name: str
    app_role: AppRole
