from uuid import UUID

from fastapi import APIRouter, Request, status

from src.modules.audit import service as audit
from src.modules.auth.deps import SessionDep, SuperadminUser
from src.modules.roles import service
from src.modules.roles.schemas import RoleIn, RoleRead, RoleUpdate

router = APIRouter(prefix="/admin/roles", tags=["admin:roles"])


def _ip(request: Request) -> str:
    return request.client.host if request.client else ""


@router.get("", response_model=list[RoleRead])
def list_roles(session: SessionDep, _: SuperadminUser) -> list[RoleRead]:
    return service.list_roles(session)


@router.post("", response_model=RoleRead, status_code=status.HTTP_201_CREATED)
def create_role(
    body: RoleIn, session: SessionDep, actor: SuperadminUser, request: Request
) -> RoleRead:
    role = service.create_role(session, body)
    audit.record(
        session,
        actor,
        "role.create",
        entity_type="role_template",
        entity_id=role.id,
        meta=body.model_dump(),
        ip=_ip(request),
    )
    return RoleRead.model_validate(role, from_attributes=True)


@router.patch("/{role_id}", response_model=RoleRead)
def update_role(
    role_id: UUID,
    body: RoleUpdate,
    session: SessionDep,
    actor: SuperadminUser,
    request: Request,
) -> RoleRead:
    role = service.update_role(session, service.get_role(session, role_id), body)
    audit.record(
        session,
        actor,
        "role.update",
        entity_type="role_template",
        entity_id=role.id,
        meta=body.model_dump(exclude_none=True),
        ip=_ip(request),
    )
    return RoleRead.model_validate(role, from_attributes=True)


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(
    role_id: UUID, session: SessionDep, actor: SuperadminUser, request: Request
) -> None:
    role = service.get_role(session, role_id)
    service.delete_role(session, role)
    audit.record(
        session,
        actor,
        "role.delete",
        entity_type="role_template",
        entity_id=role_id,
        ip=_ip(request),
    )
