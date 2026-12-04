from datetime import datetime
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel

from src.modules.users.models import utcnow


class EmailTemplate(SQLModel, table=True):
    __tablename__ = "email_template"

    key: str = Field(primary_key=True)
    subject: str
    body_html: str
    updated_at: datetime = Field(default_factory=utcnow)


class EmailProvider(SQLModel, table=True):
    """Singleton row; fetch the first row."""

    __tablename__ = "email_provider"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    driver: str = "smtp"
    host: str = ""
    port: int = 587
    username: str = ""
    secret_enc: str = ""
    from_email: str = ""
    use_tls: bool = True
    enabled: bool = False
