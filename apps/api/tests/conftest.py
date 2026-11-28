import os
import shutil
from urllib.parse import urlparse

from tests.support.paths import TEST_MEDIA_ROOT

DEFAULT_TEST_DATABASE_URL = (
    "postgresql+asyncpg://postgres:thisisapassword@localhost:4225/open_project_test"
)
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL", DEFAULT_TEST_DATABASE_URL)
database_name = urlparse(TEST_DATABASE_URL).path.lstrip("/")
if not database_name.endswith("_test"):
    raise RuntimeError(
        "TEST_DATABASE_URL phải trỏ database kết thúc bằng _test để không xóa DB dev"
    )

os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("AUTH_SECRET_KEY", "test-secret-key-that-has-32-characters")
os.environ.setdefault("COOKIE_SECURE", "false")
os.environ.setdefault("COOKIE_SAMESITE", "lax")
os.environ.setdefault("SITE_URL", "http://localhost:3000")
os.environ["SMTP_HOST"] = ""
os.environ.setdefault("APP_TIMEZONE", "Asia/Ho_Chi_Minh")
os.environ.setdefault("CORS_ORIGINS", '["http://localhost:3000"]')
shutil.rmtree(TEST_MEDIA_ROOT, ignore_errors=True)
TEST_MEDIA_ROOT.mkdir(parents=True, exist_ok=True)
os.environ["UPLOAD_DIR"] = str(TEST_MEDIA_ROOT)


def pytest_sessionfinish(session, exitstatus) -> None:
    shutil.rmtree(TEST_MEDIA_ROOT, ignore_errors=True)
