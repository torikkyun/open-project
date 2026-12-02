import asyncio
import importlib.util
from pathlib import Path
from uuid import UUID

from alembic.operations import Operations
from alembic.runtime.migration import MigrationContext
from sqlalchemy import select, text

from src.infra.db.session import get_session_factory
from src.modules.projects.models import Project
from src.modules.tasks.models import Task
from src.modules.tasks.schema import TaskCreate
from src.modules.tasks.service import create_task as create_task_record
from tests.helpers import create_project, create_task


async def test_subtasks_do_not_consume_root_numbers(auth_client):
    _, client = await auth_client("task-numbering@example.com")
    project = await create_project(client, key="DNO")
    project_id = UUID(project["id"])
    roots = [
        await create_task(client, project_id, title=f"Root {number}")
        for number in range(1, 5)
    ]
    first = await create_task(
        client, project_id, title="Child 1", parent_task_id=roots[3]["id"]
    )
    second = await create_task(
        client, project_id, title="Child 2", parent_task_id=roots[3]["id"]
    )
    fifth = await create_task(client, project_id, title="Root 5")

    assert [task["task_number"] for task in roots] == [1, 2, 3, 4]
    assert fifth["task_number"] == 5
    assert first["parent_task_id"] == roots[3]["id"]
    assert first["task_number"] < second["task_number"]
    assert len({task["task_number"] for task in [*roots, first, second, fifth]}) == 7
    assert roots[3]["position"] < first["position"] < second["position"]
    assert second["position"] < fifth["position"]
    siblings = sorted([first, second], key=lambda task: task["task_number"])
    assert f"DNO-{roots[3]['task_number']}-{siblings.index(first) + 1}" == "DNO-4-1"

    result = await client.get(
        f"/api/v1/projects/{project_id}/tasks", params={"q": "Child 1"}
    )
    assert result.status_code == 200
    assert [task["id"] for task in result.json()] == [first["id"]]


async def test_concurrent_roots_and_stale_project_counter(auth_client):
    user, client = await auth_client("concurrent-task-numbering@example.com")
    project = await create_project(client, key="CONCUR")
    project_id = UUID(project["id"])
    async with get_session_factory()() as session:
        stale_project = await session.get(Project, project_id)
        assert stale_project is not None and stale_project.next_task_number == 0
        first = await create_task(client, project_id, title="First")
        second = await create_task_record(
            session, project_id, user, TaskCreate(title="Second")
        )
        assert first["task_number"] == 1
        assert second.task_number == 2

    created = await asyncio.gather(
        *(create_task(client, project_id, title=f"Concurrent {i}") for i in range(6))
    )
    assert sorted(task["task_number"] for task in created) == list(range(3, 9))


async def test_migration_normalizes_legacy_numbers(auth_client, db_session):
    _, client = await auth_client("task-number-migration@example.com")
    project = await create_project(client, key="DNO")
    project_id = UUID(project["id"])
    roots = [
        await create_task(client, project_id, title=f"Root {number}")
        for number in range(1, 9)
    ]
    child = await create_task(
        client, project_id, title="Child", parent_task_id=roots[3]["id"]
    )
    legacy_order = [*roots[:4], child, *roots[4:]]
    await db_session.execute(
        text("UPDATE tasks SET task_number = -task_number WHERE project_id = :project"),
        {"project": project_id},
    )
    for number, task in enumerate(legacy_order, 1):
        await db_session.execute(
            text("UPDATE tasks SET task_number = :number WHERE id = :id"),
            {"number": number, "id": UUID(task["id"])},
        )
    await db_session.execute(
        text("UPDATE projects SET next_task_number = 9 WHERE id = :id"),
        {"id": project_id},
    )
    await db_session.commit()

    path = (
        Path(__file__).resolve().parents[2]
        / "alembic"
        / "versions"
        / "0010_root_task_numbers.py"
    )
    spec = importlib.util.spec_from_file_location("task_number_migration", path)
    assert spec and spec.loader
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)

    def run_revision(session):
        context = MigrationContext.configure(session.connection())
        with Operations.context(context):
            migration.upgrade()
            migration.downgrade()

    await db_session.run_sync(run_revision)
    await db_session.commit()
    db_session.expire_all()
    records = list(
        await db_session.scalars(select(Task).where(Task.project_id == project_id))
    )
    by_id = {str(task.id): task for task in records}
    assert [by_id[task["id"]].task_number for task in roots] == list(range(1, 9))
    migrated_child = by_id[child["id"]]
    assert migrated_child.task_number == 1_000_000_000
    assert str(migrated_child.parent_task_id) == roots[3]["id"]
    assert {str(task.id): task.position for task in records} == {
        task["id"]: task["position"] for task in legacy_order
    }
    db_project = await db_session.get(Project, project_id)
    assert db_project is not None and db_project.next_task_number == 8
    next_root = await create_task(client, project_id, title="Next")
    assert next_root["task_number"] == 9
