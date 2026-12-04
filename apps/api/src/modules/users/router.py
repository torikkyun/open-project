from uuid import UUID

from fastapi import APIRouter, HTTPException, Request, status

from src.modules.audit import service as audit
from src.modules.auth.deps import SessionDep, SuperadminUser
from src.modules.users import service
from src.modules.users.models import AppRole
from src.modules.users.schemas import (
    MembershipIn,
    UserAdminUpdate,
    UserProjectRead,
    UserRead,
)

router = APIRouter(prefix="/admin/users", tags=["admin:users"])


@router.get("", response_model=list[UserRead])
def list_users(
    session: SessionDep,
    _: SuperadminUser,
    q: str | None = None,
    app_role: AppRole | None = None,
    active: bool | None = None,
) -> list[UserRead]:
    return service.list_users(session, q=q, app_role=app_role, active=active)


@router.patch("/{user_id}", response_model=UserRead)
def update_user(
    user_id: UUID,
    body: UserAdminUpdate,
    session: SessionDep,
    actor: SuperadminUser,
    request: Request,
) -> UserRead:
    if user_id == actor.id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Cannot change your own account here"
        )
    user = service.update_user(
        session,
        service.get_user(session, user_id),
        is_active=body.is_active,
        app_role=body.app_role,
    )
    audit.record(
        session,
        actor,
        "user.update",
        entity_type="user",
        entity_id=user.id,
        meta=body.model_dump(exclude_none=True),
        ip=request.client.host if request.client else "",
    )
    count = len(service.list_user_projects(session, user.id))
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        app_role=user.app_role,
        is_active=user.is_active,
        created_at=user.created_at,
        project_count=count,
    )


@router.get("/{user_id}/projects", response_model=list[UserProjectRead])
def list_user_projects(
    user_id: UUID, session: SessionDep, _: SuperadminUser
) -> list[UserProjectRead]:
    service.get_user(session, user_id)
    return service.list_user_projects(session, user_id)


@router.put("/{user_id}/projects/{project_id}", response_model=UserProjectRead)
def set_membership(
    user_id: UUID,
    project_id: UUID,
    body: MembershipIn,
    session: SessionDep,
    actor: SuperadminUser,
    request: Request,
) -> UserProjectRead:
    service.set_membership(session, user_id, project_id, body.role_template_id)
    audit.record(
        session,
        actor,
        "project.membership.set",
        entity_type="project_member",
        entity_id=f"{project_id}:{user_id}",
        meta={"role_template_id": str(body.role_template_id)},
        ip=request.client.host if request.client else "",
    )
    rows = [
        row
        for row in service.list_user_projects(session, user_id)
        if row.project_id == project_id
    ]
    return rows[0]


@router.delete(
    "/{user_id}/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT
)
def remove_membership(
    user_id: UUID,
    project_id: UUID,
    session: SessionDep,
    actor: SuperadminUser,
    request: Request,
) -> None:
    service.remove_membership(session, user_id, project_id)
    audit.record(
        session,
        actor,
        "project.membership.remove",
        entity_type="project_member",
        entity_id=f"{project_id}:{user_id}",
        ip=request.client.host if request.client else "",
    )
