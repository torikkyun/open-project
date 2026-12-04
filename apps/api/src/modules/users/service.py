from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from src.modules.projects.models import Project, ProjectMember
from src.modules.roles.models import RoleTemplate
from src.modules.users.models import AppRole, User
from src.modules.users.schemas import UserProjectRead, UserRead


def get_user(session: Session, user_id: UUID) -> User:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return user


def list_users(
    session: Session,
    *,
    q: str | None = None,
    app_role: AppRole | None = None,
    active: bool | None = None,
) -> list[UserRead]:
    stmt = select(User)
    if q:
        like = f"%{q.strip().lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(User.email).like(like), func.lower(User.full_name).like(like)
            )
        )
    if app_role is not None:
        stmt = stmt.where(User.app_role == app_role)
    if active is not None:
        stmt = stmt.where(User.is_active == active)
    users = session.scalars(stmt.order_by(User.created_at.desc())).all()

    ids = [u.id for u in users]
    counts: dict[UUID, int] = {}
    if ids:
        rows = session.execute(
            select(ProjectMember.user_id, func.count())
            .where(ProjectMember.user_id.in_(ids))
            .group_by(ProjectMember.user_id)
        ).all()
        counts = {user_id: count for user_id, count in rows}

    return [
        UserRead(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            app_role=u.app_role,
            is_active=u.is_active,
            created_at=u.created_at,
            project_count=counts.get(u.id, 0),
        )
        for u in users
    ]


def update_user(
    session: Session,
    user: User,
    *,
    is_active: bool | None,
    app_role: AppRole | None,
) -> User:
    if is_active is not None and is_active != user.is_active:
        user.is_active = is_active
        user.locked_at = None if is_active else datetime.now(UTC)
    if app_role is not None:
        user.app_role = app_role
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def list_user_projects(session: Session, user_id: UUID) -> list[UserProjectRead]:
    rows = session.execute(
        select(ProjectMember, Project, RoleTemplate)
        .join(Project, Project.id == ProjectMember.project_id)
        .join(RoleTemplate, RoleTemplate.id == ProjectMember.role_template_id)
        .where(ProjectMember.user_id == user_id)
        .order_by(Project.name)
    ).all()
    return [
        UserProjectRead(
            project_id=project.id,
            project_name=project.name,
            role_template_id=role.id,
            role_key=role.key,
            role_name=role.name,
            joined_at=member.joined_at,
        )
        for member, project, role in rows
    ]


def set_membership(
    session: Session, user_id: UUID, project_id: UUID, role_template_id: UUID
) -> ProjectMember:
    get_user(session, user_id)
    if session.get(Project, project_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    if session.get(RoleTemplate, role_template_id) is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Role template not found")

    member = session.get(ProjectMember, (project_id, user_id))
    if member is None:
        member = ProjectMember(
            project_id=project_id,
            user_id=user_id,
            role_template_id=role_template_id,
        )
    else:
        member.role_template_id = role_template_id
    session.add(member)
    session.commit()
    return member


def remove_membership(session: Session, user_id: UUID, project_id: UUID) -> None:
    member = session.get(ProjectMember, (project_id, user_id))
    if member is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Membership not found")
    session.delete(member)
    session.commit()
