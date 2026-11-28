import re
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.projects.models import ProjectMember
from src.modules.users.models import User

MENTION_RE = re.compile(
    r"@\[[^\]\n]{1,160}\]\(([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"
    r"[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\)"
)


def mentioned_ids(body: str) -> list[UUID]:
    found: list[UUID] = []
    for match in MENTION_RE.finditer(body):
        try:
            user_id = UUID(match.group(1))
        except ValueError:
            continue
        if user_id not in found:
            found.append(user_id)
    return found


async def mentioned_members(
    session: AsyncSession, project_id: UUID, body: str
) -> list[UUID]:
    ids = mentioned_ids(body)
    if not ids:
        return []
    result = await session.scalars(
        select(User.id)
        .join(ProjectMember, ProjectMember.user_id == User.id)
        .where(
            User.id.in_(ids),
            ProjectMember.project_id == project_id,
            User.is_active.is_(True),
        )
    )
    members = set(result)
    return [user_id for user_id in ids if user_id in members]
