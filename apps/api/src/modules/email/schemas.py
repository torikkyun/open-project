from datetime import datetime

from sqlmodel import SQLModel


class EmailTemplateRead(SQLModel):
    key: str
    subject: str
    body_html: str
    updated_at: datetime


class EmailTemplateUpdate(SQLModel):
    subject: str
    body_html: str


class EmailProviderRead(SQLModel):
    driver: str
    host: str
    port: int
    username: str
    from_email: str
    use_tls: bool
    enabled: bool
    has_secret: bool


class EmailProviderUpdate(SQLModel):
    driver: str = "smtp"
    host: str = ""
    port: int = 587
    username: str = ""
    secret: str | None = None  # None keeps the stored secret
    from_email: str = ""
    use_tls: bool = True
    enabled: bool = False


class TestEmailIn(SQLModel):
    to: str
