from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi import status as http_status

from src.modules.integrations import mcp
from src.modules.statuses.models import ProjectStatus
from src.modules.tasks.models import Task


def test_parse_datetime_handles_iso_and_z():
    assert mcp.parse_datetime(None) is None

    zulu = mcp.parse_datetime("2026-01-02T03:04:05Z")
    assert zulu == datetime(2026, 1, 2, 3, 4, 5, tzinfo=UTC)

    naive = mcp.parse_datetime("2026-01-02T03:04:05")
    assert naive == datetime(2026, 1, 2, 3, 4, 5, tzinfo=UTC)


@pytest.mark.parametrize("value", ["", "   ", "khong-phai-ngay", 123, True])
def test_parse_datetime_rejects_invalid(value):
    with pytest.raises(HTTPException) as error:
        mcp.parse_datetime(value)
    assert error.value.status_code == http_status.HTTP_422_UNPROCESSABLE_CONTENT


def test_string_argument_helpers():
    assert mcp.require_str({"name": "  giá trị  "}, "name") == "giá trị"
    with pytest.raises(HTTPException):
        mcp.require_str({}, "name")
    with pytest.raises(HTTPException):
        mcp.require_str({"name": "   "}, "name")
    with pytest.raises(HTTPException):
        mcp.require_str({"name": 1}, "name")

    assert mcp.optional_str({}, "name") is None
    assert mcp.optional_str({"name": "  x  "}, "name") == "  x  "
    with pytest.raises(HTTPException):
        mcp.optional_str({"name": 1}, "name")


def test_tool_and_text_result_shapes():
    definition = mcp.tool("demo", "Mô tả", {"name": {"type": "string"}}, ["name"])
    assert definition == {
        "name": "demo",
        "description": "Mô tả",
        "inputSchema": {
            "type": "object",
            "properties": {"name": {"type": "string"}},
            "required": ["name"],
            "additionalProperties": False,
        },
    }

    result = mcp.text_result({"message": "Xin chào"})
    assert result["isError"] is False
    assert "Xin chào" in result["content"][0]["text"]
    assert mcp.text_result("text", is_error=True)["isError"] is True


def test_rpc_helpers():
    assert mcp.rpc_error(1, -32600, "bad") == {
        "jsonrpc": "2.0",
        "id": 1,
        "error": {"code": -32600, "message": "bad"},
    }
    assert mcp.rpc_result(2, {"ok": True}) == {
        "jsonrpc": "2.0",
        "id": 2,
        "result": {"ok": True},
    }


def test_task_summary_and_detail_formatting():
    project_id = uuid4()
    status = ProjectStatus(id=uuid4(), key="todo")
    moment = datetime(2026, 1, 1, tzinfo=UTC)
    task = Task(
        id=uuid4(),
        project_id=project_id,
        task_number=12,
        title="Việc",
        priority="high",
        status_id=status.id,
    )
    task.status_ref = status
    task.description = "Mô tả"
    task.start_at = None
    task.reporter_id = uuid4()
    task.created_by = uuid4()
    task.github_issue_number = 3
    task.github_issue_url = "https://github.com/o/r/issues/3"
    task.created_at = moment
    task.updated_at = moment

    summary = mcp.task_summary(task, "OP")
    assert summary["key"] == "OP-12"
    assert summary["id"] == str(task.id)
    assert summary["status"] == "todo"
    assert summary["assignee_id"] is None
    assert summary["due_at"] is None

    detail = mcp.task_detail(task, "OP")
    assert detail["description"] == "Mô tả"
    assert detail["github_issue_number"] == 3
    assert detail["created_at"] == moment.isoformat()
    assert detail["updated_at"] == moment.isoformat()


def test_task_ref_pattern():
    assert mcp.TASK_REF.fullmatch("OP-12") is not None
    assert mcp.TASK_REF.fullmatch("op-12") is not None
    assert mcp.TASK_REF.fullmatch("OP") is None
    assert mcp.TASK_REF.fullmatch("1P-12") is None
