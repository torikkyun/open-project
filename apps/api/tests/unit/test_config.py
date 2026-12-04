import pytest

from src.core.config import load_settings


def test_load_settings_reports_missing_credentials(monkeypatch):
    monkeypatch.delenv("JWT_SECRET", raising=False)
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)

    with pytest.raises(RuntimeError) as excinfo:
        load_settings(_env_file=None)

    message = str(excinfo.value)
    assert "JWT_SECRET" in message
    assert "ADMIN_PASSWORD" in message
    assert ".env.example" in message


def test_load_settings_accepts_configured_credentials(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "test-jwt-secret-not-for-production")
    monkeypatch.setenv("ADMIN_PASSWORD", "test-admin-password")

    settings = load_settings(_env_file=None)

    assert settings.jwt_secret == "test-jwt-secret-not-for-production"
    assert settings.admin_password == "test-admin-password"
