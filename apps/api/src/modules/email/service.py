import smtplib
from datetime import UTC, datetime
from email.message import EmailMessage

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.core.security import decrypt_secret, encrypt_secret
from src.modules.email.models import EmailProvider, EmailTemplate
from src.modules.email.schemas import (
    EmailProviderRead,
    EmailProviderUpdate,
    EmailTemplateUpdate,
)

VERIFY_EMAIL_SAMPLE = "Xin chào, bấm vào liên kết sau để xác minh email: {{verify_url}}"


def get_template(session: Session, key: str) -> EmailTemplate:
    template = session.get(EmailTemplate, key)
    if template is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Email template not found")
    return template


def list_templates(session: Session) -> list[EmailTemplate]:
    return list(session.scalars(select(EmailTemplate).order_by(EmailTemplate.key)))


def upsert_template(
    session: Session, key: str, body: EmailTemplateUpdate
) -> EmailTemplate:
    template = session.get(EmailTemplate, key)
    if template is None:
        template = EmailTemplate(
            key=key, subject=body.subject, body_html=body.body_html
        )
    else:
        template.subject = body.subject
        template.body_html = body.body_html
        template.updated_at = datetime.now(UTC)
    session.add(template)
    session.commit()
    session.refresh(template)
    return template


def get_provider(session: Session) -> EmailProvider:
    provider = session.scalar(select(EmailProvider))
    if provider is None:
        provider = EmailProvider()
        session.add(provider)
        session.commit()
        session.refresh(provider)
    return provider


def update_provider(session: Session, body: EmailProviderUpdate) -> EmailProvider:
    provider = get_provider(session)
    data = body.model_dump(exclude={"secret"})
    for field, value in data.items():
        setattr(provider, field, value)
    if body.secret:
        provider.secret_enc = encrypt_secret(body.secret)
    session.add(provider)
    session.commit()
    session.refresh(provider)
    return provider


def to_provider_read(provider: EmailProvider) -> EmailProviderRead:
    return EmailProviderRead(
        driver=provider.driver,
        host=provider.host,
        port=provider.port,
        username=provider.username,
        from_email=provider.from_email,
        use_tls=provider.use_tls,
        enabled=provider.enabled,
        has_secret=bool(provider.secret_enc),
    )


def _connect(host: str, port: int) -> smtplib.SMTP:
    # Port 465 expects TLS on connect (Gmail, most providers); STARTTLS is for 587.
    if port == 465:
        return smtplib.SMTP_SSL(host, port, timeout=10)
    return smtplib.SMTP(host, port, timeout=10)


def send_test(session: Session, to: str) -> EmailProvider:
    provider = get_provider(session)
    if not provider.enabled or not provider.host:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Email provider not enabled")
    secret = decrypt_secret(provider.secret_enc) if provider.username else ""
    if provider.username and not secret:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "SMTP password missing or unreadable; save it again",
        )
    template = session.get(EmailTemplate, "verify_email")
    message = EmailMessage()
    message["Subject"] = template.subject if template else "Test email"
    message["From"] = provider.from_email or provider.username
    message["To"] = to
    body = template.body_html if template else "Test email from god mode"
    message.set_content(body, subtype="html")
    try:
        with _connect(provider.host, provider.port) as smtp:
            if provider.use_tls and provider.port != 465:
                smtp.starttls()
            if provider.username:
                smtp.login(provider.username, secret)
            smtp.send_message(message)
    except OSError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"SMTP error: {exc}") from exc
    return provider
