import smtplib

import pytest

from src.infra import mail
from src.infra.settings import Settings, settings


def test_render_template_substitutes_values():
    html = mail.render_template(
        "password_reset",
        app_name="Open Project",
        full_name="Nguyễn An",
        reset_url="http://localhost:3000/reset?token=abc",
        expires_minutes=10,
        support_email="support@example.com",
    )

    assert "Nguyễn An" in html
    assert "http://localhost:3000/reset?token=abc" in html
    assert "10 phút" in html
    assert "support@example.com" in html


def test_render_template_missing_value_raises():
    with pytest.raises(KeyError):
        mail.render_template("password_reset", app_name="Open Project")


@pytest.mark.parametrize(
    ("site_url", "expected"),
    [
        ("https://app.example.com", "https://app.example.com/reset"),
        ("app.example.com", "https://app.example.com/reset"),
        ("http://localhost:3000/", "http://localhost:3000/reset"),
    ],
)
def test_reset_password_url(site_url, expected):
    custom = Settings(_env_file=None, site_url=site_url)
    assert custom.reset_password_url == expected


def test_reset_password_link(monkeypatch):
    monkeypatch.setattr(settings, "site_url", "https://app.example.com")
    assert (
        mail.reset_password_link("token-123")
        == "https://app.example.com/reset?token=token-123"
    )


async def test_send_password_reset_requires_smtp(monkeypatch):
    monkeypatch.setattr(settings, "smtp_host", "")
    with pytest.raises(mail.MailNotConfigured):
        await mail.send_password_reset("user@example.com", "An", "token")


async def test_send_password_reset_builds_email(monkeypatch):
    calls: list[tuple[str, str, str, str]] = []

    def fake_send(to: str, subject: str, text: str, html: str) -> None:
        calls.append((to, subject, text, html))

    monkeypatch.setattr(mail, "_send", fake_send)
    monkeypatch.setattr(settings, "smtp_host", "smtp.example.com")
    monkeypatch.setattr(settings, "email_app_name", "Open Project")

    await mail.send_password_reset("user@example.com", "An", "token-abc")

    assert len(calls) == 1
    to, subject, text, html = calls[0]
    assert to == "user@example.com"
    assert "Đặt lại mật khẩu" in subject
    assert "token-abc" in text
    assert "An" in html


def test_send_uses_smtp_ssl_and_login(monkeypatch):
    instances: list[object] = []

    class FakeSMTP:
        def __init__(self, host: str, port: int, timeout: int = 10) -> None:
            self.host = host
            self.port = port
            self.timeout = timeout
            self.logged_in = None
            self.message = None
            instances.append(self)

        def __enter__(self):
            return self

        def __exit__(self, *args) -> bool:
            return False

        def login(self, user: str, password: str) -> None:
            self.logged_in = (user, password)

        def send_message(self, message) -> None:
            self.message = message

    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSMTP)
    monkeypatch.setattr(settings, "smtp_host", "smtp.example.com")
    monkeypatch.setattr(settings, "smtp_port", 465)
    monkeypatch.setattr(settings, "smtp_secure", True)
    monkeypatch.setattr(settings, "smtp_user", "sender@example.com")
    monkeypatch.setattr(settings, "smtp_password", "secret")
    monkeypatch.setattr(settings, "smtp_from", "")

    mail._send("to@example.com", "Chủ đề", "Nội dung", "<p>HTML</p>")

    server = instances[0]
    assert (server.host, server.port) == ("smtp.example.com", 465)
    assert server.logged_in == ("sender@example.com", "secret")
    assert server.message["To"] == "to@example.com"
    assert server.message["From"] == "sender@example.com"
    assert server.message["Subject"] == "Chủ đề"
    assert server.message.get_content_type() == "multipart/alternative"


def test_send_uses_plain_smtp_without_login(monkeypatch):
    instances: list[object] = []

    class FakeSMTP:
        def __init__(self, host: str, port: int, timeout: int = 10) -> None:
            self.logged_in = None
            instances.append(self)

        def __enter__(self):
            return self

        def __exit__(self, *args) -> bool:
            return False

        def login(self, user: str, password: str) -> None:
            self.logged_in = (user, password)

        def send_message(self, message) -> None:
            self.message = message

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(settings, "smtp_host", "localhost")
    monkeypatch.setattr(settings, "smtp_secure", False)
    monkeypatch.setattr(settings, "smtp_user", "")

    mail._send("to@example.com", "Chủ đề", "Nội dung", "<p>HTML</p>")

    assert instances[0].logged_in is None
