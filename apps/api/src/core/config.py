from typing import Any

from pydantic import ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = (
        "postgresql+psycopg://postgres:thisisapassword@localhost:5433/open_project"
    )
    jwt_secret: str
    jwt_ttl_minutes: int = 1440
    admin_email: str = "admin@example.com"
    admin_password: str
    cors_origins: list[str] = [
        "http://localhost:3101",
        "http://127.0.0.1:3101",
        "http://localhost:3000",
        "http://localhost:5173",
    ]


def load_settings(**overrides: Any) -> Settings:
    """Load settings, turning missing credentials into one actionable error."""
    try:
        return Settings(**overrides)
    except ValidationError as exc:
        missing = sorted(
            str(error["loc"][0]).upper()
            for error in exc.errors()
            if error["type"] == "missing"
        )
        if not missing:
            raise
        raise RuntimeError(
            "Missing required configuration: "
            f"{', '.join(missing)}. Copy apps/api/.env.example to apps/api/.env "
            "and set those values (docker compose reads that file as the api-dev "
            "env_file), or export them in the environment before starting the API."
        ) from exc


settings = load_settings()
