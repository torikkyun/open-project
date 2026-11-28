import hashlib
import hmac

import pytest

from src.modules.integrations.github import (
    issue_description,
    issue_status,
    verify_github_signature,
)

SECRET = "s" * 32


def signature(body: bytes, secret: str = SECRET) -> str:
    return "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def test_verify_github_signature_accepts_valid_hmac():
    body = b'{"action":"opened"}'
    assert verify_github_signature(SECRET, body, signature(body))


def test_verify_github_signature_rejects_invalid_and_missing():
    body = b'{"action":"opened"}'
    assert not verify_github_signature(SECRET, body, None)
    assert not verify_github_signature(SECRET, body, "")
    assert not verify_github_signature(SECRET, body, "sha256=bad")
    assert not verify_github_signature(SECRET, body, signature(body, "x" * 32))
    assert not verify_github_signature(SECRET, b"other", signature(body))


@pytest.mark.parametrize(
    ("action", "expected"),
    [
        ("closed", "completed"),
        ("reopened", "unstarted"),
        ("opened", None),
        ("edited", None),
        ("other", None),
    ],
)
def test_issue_status_maps_category(action, expected):
    assert issue_status(action) == expected


def test_issue_description_combines_body_and_url():
    issue = {"body": "  Nội dung  ", "html_url": "https://github.com/o/r/issues/1"}
    assert issue_description(issue) == (
        "Nội dung\n\nGitHub: https://github.com/o/r/issues/1"
    )

    assert issue_description({"html_url": "https://example.com/1"}) == (
        "GitHub: https://example.com/1"
    )
    assert issue_description({}) is None
    assert issue_description({"body": "   ", "html_url": ""}) is None
