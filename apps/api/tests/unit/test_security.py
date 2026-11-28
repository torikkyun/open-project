from uuid import uuid4

import jwt
import pytest

from src.infra import security
from src.infra.settings import settings


def test_password_hash_roundtrip():
    hashed = security.hash_password("Secret@12345")
    assert hashed != "Secret@12345"
    assert security.verify_password("Secret@12345", hashed)
    assert not security.verify_password("sai-mat-khau", hashed)


def test_token_generators_and_hashes():
    reset = security.generate_reset_token()
    assert reset != security.generate_reset_token()
    assert len(security.hash_reset_token(reset)) == 64
    assert security.hash_reset_token(reset) == security.hash_reset_token(reset)

    api = security.generate_api_token()
    assert api.startswith("op_")
    assert len(security.hash_api_token(api)) == 64

    device = security.generate_device_token()
    assert device != security.generate_device_token()
    assert len(security.hash_device_token(device)) == 64

    assert len(security.hash_otp("123456")) == 64
    assert len(security.hash_refresh_token("refresh")) == 64


def test_access_and_refresh_tokens_roundtrip():
    subject = uuid4()
    access = security.create_access_token(subject)
    refresh = security.create_refresh_token(subject)

    assert security.decode_access_token(access) == subject
    assert security.decode_refresh_token(refresh) == subject

    with pytest.raises(TypeError):
        security.decode_refresh_token(access)
    with pytest.raises(TypeError):
        security.decode_access_token(refresh)

    payload = jwt.decode(access, settings.auth_secret_key, algorithms=["HS256"])
    assert payload["sub"] == str(subject)
    assert payload["type"] == "access"
    assert "exp" in payload
    assert "jti" in payload


def test_tokens_created_in_same_second_are_unique():
    subject = uuid4()
    first_access = security.create_access_token(subject)
    second_access = security.create_access_token(subject)
    first_refresh = security.create_refresh_token(subject)
    second_refresh = security.create_refresh_token(subject)

    assert first_access != second_access
    assert first_refresh != second_refresh


def test_tampered_token_is_rejected():
    token = security.create_access_token(uuid4())
    index = len(token) // 2
    replacement = "A" if token[index] != "A" else "B"
    tampered = token[:index] + replacement + token[index + 1 :]
    with pytest.raises(jwt.InvalidTokenError):
        security.decode_access_token(tampered)


def test_expired_access_token_is_rejected(monkeypatch):
    monkeypatch.setattr(settings, "auth_token_expire_minutes", -1)
    token = security.create_access_token(uuid4())
    with pytest.raises(jwt.ExpiredSignatureError):
        security.decode_access_token(token)


def test_wrong_secret_is_rejected(monkeypatch):
    token = security.create_access_token(uuid4())
    monkeypatch.setattr(settings, "auth_secret_key", "x" * 32)
    with pytest.raises(jwt.InvalidSignatureError):
        security.decode_access_token(token)


def test_short_secret_fails_closed(monkeypatch):
    access = security.create_access_token(uuid4())
    refresh = security.create_refresh_token(uuid4())
    monkeypatch.setattr(settings, "auth_secret_key", "too-short")

    with pytest.raises(RuntimeError):
        security.create_access_token(uuid4())
    with pytest.raises(RuntimeError):
        security.create_refresh_token(uuid4())
    with pytest.raises(RuntimeError):
        security.decode_access_token(access)
    with pytest.raises(RuntimeError):
        security.decode_refresh_token(refresh)


@pytest.mark.parametrize(
    ("authorization", "expected"),
    [
        (None, None),
        ("", None),
        ("Bearer abc", "abc"),
        ("bearer   abc   ", "abc"),
        ("BEARER abc", "abc"),
        ("Basic abc", None),
        ("Bearer", None),
        ("Bearer   ", None),
    ],
)
def test_bearer_token_parsing(authorization, expected):
    from src.modules.auth.dependencies import bearer_token

    assert bearer_token(authorization) == expected
