import smtplib

from src.modules.email.service import _connect


def test_connect_uses_implicit_tls_only_on_port_465(monkeypatch):
    calls: list[tuple[str, str, int]] = []

    monkeypatch.setattr(
        smtplib,
        "SMTP_SSL",
        lambda host, port, timeout: calls.append(("ssl", host, port)) or object(),
    )
    monkeypatch.setattr(
        smtplib,
        "SMTP",
        lambda host, port, timeout: calls.append(("plain", host, port)) or object(),
    )

    _connect("smtp.gmail.com", 465)
    _connect("smtp.gmail.com", 587)

    assert calls == [
        ("ssl", "smtp.gmail.com", 465),
        ("plain", "smtp.gmail.com", 587),
    ]
