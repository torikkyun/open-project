from fastapi import APIRouter, Request

from src.modules.audit import service as audit
from src.modules.auth.deps import SessionDep, SuperadminUser
from src.modules.email import service
from src.modules.email.schemas import (
    EmailProviderRead,
    EmailProviderUpdate,
    EmailTemplateRead,
    EmailTemplateUpdate,
    TestEmailIn,
)

router = APIRouter(prefix="/admin/email", tags=["admin:email"])


@router.get("/templates", response_model=list[EmailTemplateRead])
def list_templates(session: SessionDep, _: SuperadminUser) -> list[EmailTemplateRead]:
    return [
        EmailTemplateRead.model_validate(t, from_attributes=True)
        for t in service.list_templates(session)
    ]


@router.get("/templates/{key}", response_model=EmailTemplateRead)
def get_template(key: str, session: SessionDep, _: SuperadminUser) -> EmailTemplateRead:
    return EmailTemplateRead.model_validate(
        service.get_template(session, key), from_attributes=True
    )


@router.put("/templates/{key}", response_model=EmailTemplateRead)
def upsert_template(
    key: str,
    body: EmailTemplateUpdate,
    session: SessionDep,
    actor: SuperadminUser,
    request: Request,
) -> EmailTemplateRead:
    template = service.upsert_template(session, key, body)
    audit.record(
        session,
        actor,
        "email_template.update",
        entity_type="email_template",
        entity_id=key,
        ip=request.client.host if request.client else "",
    )
    return EmailTemplateRead.model_validate(template, from_attributes=True)


@router.get("/provider", response_model=EmailProviderRead)
def get_provider(session: SessionDep, _: SuperadminUser) -> EmailProviderRead:
    return service.to_provider_read(service.get_provider(session))


@router.put("/provider", response_model=EmailProviderRead)
def update_provider(
    body: EmailProviderUpdate,
    session: SessionDep,
    actor: SuperadminUser,
    request: Request,
) -> EmailProviderRead:
    provider = service.update_provider(session, body)
    audit.record(
        session,
        actor,
        "email_provider.update",
        entity_type="email_provider",
        entity_id=provider.id,
        meta=body.model_dump(exclude={"secret"}),
        ip=request.client.host if request.client else "",
    )
    return service.to_provider_read(provider)


@router.post("/test", status_code=204)
def send_test(
    body: TestEmailIn, session: SessionDep, actor: SuperadminUser, request: Request
) -> None:
    provider = service.send_test(session, body.to)
    audit.record(
        session,
        actor,
        "email.test",
        entity_type="email_provider",
        entity_id=provider.id,
        meta={"to": body.to},
        ip=request.client.host if request.client else "",
    )
