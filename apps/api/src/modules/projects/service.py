from sqlalchemy import func, select
from sqlalchemy.orm import Session

from src.modules.projects.models import Project, ProjectMember
from src.modules.projects.schemas import ProjectRead, ProjectStats
from src.modules.users.models import User


def list_projects(session: Session, q: str | None = None) -> list[ProjectRead]:
    counts = (
        select(ProjectMember.project_id, func.count().label("member_count"))
        .group_by(ProjectMember.project_id)
        .subquery()
    )
    stmt = (
        select(Project, User.email, func.coalesce(counts.c.member_count, 0))
        .join(User, User.id == Project.owner_id)
        .outerjoin(counts, counts.c.project_id == Project.id)
    )
    if q:
        stmt = stmt.where(func.lower(Project.name).like(f"%{q.strip().lower()}%"))
    rows = session.execute(stmt.order_by(Project.created_at.desc())).all()
    return [
        ProjectRead(
            id=project.id,
            name=project.name,
            slug=project.slug,
            owner_id=project.owner_id,
            owner_email=email,
            storage_quota_mb=project.storage_quota_mb,
            member_count=member_count,
            created_at=project.created_at,
            archived_at=project.archived_at,
        )
        for project, email, member_count in rows
    ]


def stats(session: Session) -> ProjectStats:
    total = session.scalar(select(func.count()).select_from(Project)) or 0
    archived = (
        session.scalar(
            select(func.count())
            .select_from(Project)
            .where(Project.archived_at.is_not(None))
        )
        or 0
    )
    memberships = session.scalar(select(func.count()).select_from(ProjectMember)) or 0
    return ProjectStats(
        total=total,
        active=total - archived,
        archived=archived,
        memberships=memberships,
        avg_members_per_project=round(memberships / total, 2) if total else 0.0,
    )
