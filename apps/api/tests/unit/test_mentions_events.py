from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from src.modules.tasks.mentions import MENTION_RE, mentioned_ids, mentioned_members


def test_mentioned_ids_finds_unique_valid_uuids():
    first = uuid4()
    second = uuid4()
    body = f"@[An]({first}) và @[Bình]({second}) và @[An]({first})"

    assert mentioned_ids(body) == [first, second]


@pytest.mark.parametrize(
    "body",
    [
        "không có mention",
        "@[An](khong-phai-uuid)",
        "@[An](00000000-0000-0000-0000-00000000000)",
        "@[A\nB](00000000-0000-0000-0000-000000000001)",
    ],
)
def test_mentioned_ids_ignores_invalid(body):
    assert mentioned_ids(body) == []


def test_mentioned_ids_respects_name_length_limit():
    user_id = uuid4()
    assert mentioned_ids(f"@[{'a' * 160}]({user_id})") == [user_id]
    assert mentioned_ids(f"@[{'a' * 161}]({user_id})") == []


def test_mention_regex_is_anchored_to_uuid_format():
    assert MENTION_RE.fullmatch(f"@[An]({uuid4()})") is not None


async def test_mentioned_members_filters_by_project_membership():
    member_id = uuid4()
    outsider_id = uuid4()
    session = AsyncMock()
    session.scalars.return_value = [member_id]

    body = f"@[An]({member_id}) @[Ngoài]({outsider_id})"
    result = await mentioned_members(session, uuid4(), body)

    assert result == [member_id]
    session.scalars.assert_awaited_once()


async def test_mentioned_members_skips_query_without_mentions():
    session = AsyncMock()
    assert await mentioned_members(session, uuid4(), "không có ai") == []
    session.scalars.assert_not_awaited()
