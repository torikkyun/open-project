import pytest

from src.infra.db import seed


async def test_main_requires_seed_password(monkeypatch):
    monkeypatch.delenv("SEED_ADMIN_PASSWORD", raising=False)
    with pytest.raises(RuntimeError, match="SEED_ADMIN_PASSWORD"):
        await seed.main()
