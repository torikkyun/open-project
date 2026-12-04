from datetime import UTC, datetime
from uuid import uuid4

import pytest

from src.core.db import SessionLocal
from src.modules.projects.models import Project, ProjectMember
from src.modules.projects.service import list_projects, stats
from src.modules.roles.models import RoleTemplate
from src.modules.users.models import User


@pytest.fixture
def project_data():
    suffix = uuid4().hex
    with SessionLocal() as session:
        owner = User(email=f"owner-{suffix}@example.com")
        member = User(email=f"member-{suffix}@example.com")
        role = RoleTemplate(key=f"member-{suffix}", name="Member")
        session.add_all([owner, member, role])
        session.flush()

        active = Project(
            name="Pilot One",
            slug=f"pilot-one-{suffix}",
            owner_id=owner.id,
        )
        archived = Project(
            name="Archived Sprint",
            slug=f"archived-sprint-{suffix}",
            owner_id=owner.id,
            archived_at=datetime.now(UTC),
        )
        session.add_all([active, archived])
        session.flush()

        membership = ProjectMember(
            project_id=active.id,
            user_id=member.id,
            role_template_id=role.id,
        )
        session.add(membership)
        session.commit()

        try:
            yield session, active.slug
        finally:
            session.delete(membership)
            session.flush()
            session.delete(active)
            session.delete(archived)
            session.delete(role)
            session.delete(member)
            session.delete(owner)
            session.commit()


def test_project_queries_include_member_counts_and_stats(project_data):
    session, active_slug = project_data

    projects = list_projects(session, q="  PILOT ")
    assert len(projects) == 1
    assert projects[0].slug == active_slug
    assert projects[0].owner_email.startswith("owner-")
    assert projects[0].member_count == 1

    result = stats(session)
    assert result.total == 2
    assert result.active == 1
    assert result.archived == 1
    assert result.memberships == 1
    assert result.avg_members_per_project == 0.5
