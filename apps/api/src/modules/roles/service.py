from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from src.modules.projects.models import ProjectMember
from src.modules.roles.models import RoleTemplate
from src.modules.roles.schemas import RoleIn, RoleRead, RoleUpdate


def list_roles(session: Session) -> list[RoleRead]:
    roles = session.scalars(select(RoleTemplate).order_by(RoleTemplate.id)).all()
    return [RoleRead.model_validate(role, from_attributes=True) for role in roles]


def get_role(session: Session, role_id: UUID) -> RoleTemplate:
    role = session.get(RoleTemplate, role_id)
    if role is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")
    return role


def create_role(session: Session, body: RoleIn) -> RoleTemplate:
    if session.scalar(select(RoleTemplate).where(RoleTemplate.key == body.key)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Role key already exists")
    role = RoleTemplate(**body.model_dump())
    session.add(role)
    session.commit()
    session.refresh(role)
    return role


def update_role(session: Session, role: RoleTemplate, body: RoleUpdate) -> RoleTemplate:
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(role, field, value)
    session.add(role)
    session.commit()
    session.refresh(role)
    return role


def delete_role(session: Session, role: RoleTemplate) -> None:
    if role.is_system:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot delete a system role")
    in_use = session.scalar(
        select(func.count())
        .select_from(ProjectMember)
        .where(ProjectMember.role_template_id == role.id)
    )
    if in_use:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Role is used by a project member"
        )
    session.delete(role)
    session.commit()
