from starlette.responses import Response

from src.infra.settings import settings
from src.modules.auth import router as auth_router


def _headers(response: Response) -> list[str]:
    return response.headers.getlist("set-cookie")


def test_set_auth_cookies_flags(monkeypatch):
    monkeypatch.setattr(settings, "cookie_secure", True)
    monkeypatch.setattr(settings, "cookie_samesite", "strict")
    monkeypatch.setattr(settings, "auth_token_expire_minutes", 10)
    monkeypatch.setattr(settings, "auth_refresh_token_expire_days", 2)

    response = Response()
    auth_router.set_auth_cookies(response, "access-value", "refresh-value")

    headers = _headers(response)
    access_header = next(h for h in headers if h.startswith(auth_router.ACCESS_COOKIE))
    refresh_header = next(
        h for h in headers if h.startswith(auth_router.REFRESH_COOKIE)
    )

    access_lower = access_header.lower()
    assert "httponly" in access_lower
    assert "secure" in access_lower
    assert "samesite=strict" in access_lower
    assert "max-age=600" in access_lower

    refresh_lower = refresh_header.lower()
    assert "path=/api/v1/auth" in refresh_lower
    assert "max-age=172800" in refresh_lower


def test_set_auth_cookies_without_secure(monkeypatch):
    monkeypatch.setattr(settings, "cookie_secure", False)
    response = Response()
    auth_router.set_auth_cookies(response, "access-value", "refresh-value")

    for header in _headers(response):
        assert "secure" not in header.lower()


def test_clear_auth_cookies_expires_both(monkeypatch):
    response = Response()
    auth_router.clear_auth_cookies(response)

    headers = _headers(response)
    access_header = next(h for h in headers if h.startswith(auth_router.ACCESS_COOKIE))
    refresh_header = next(
        h for h in headers if h.startswith(auth_router.REFRESH_COOKIE)
    )
    assert "max-age=0" in access_header.lower()
    assert "max-age=0" in refresh_header.lower()
    assert "path=/api/v1/auth" in refresh_header.lower()
