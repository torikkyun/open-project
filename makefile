.PHONY: docker-dev docker-test test-api test-api-unit test-api-integration test-api-e2e test-api-coverage migration-new migration-up migration-current migration-history migration-down seed check format

COMPOSE_DEV := docker compose -f docker/compose.dev.yml
COMPOSE_TEST := docker compose -f docker/compose.test.yml
ALEMBIC := /opt/venv/bin/alembic

docker-dev:
	$(COMPOSE_DEV) up -d --build
docker-test:
	$(COMPOSE_TEST) up -d --build

# Chạy test API trên PostgreSQL test (docker-test phải đang chạy).
test-api:
	cd apps/api && uv run pytest

# Unit test thuần, không cần PostgreSQL.
test-api-unit:
	cd apps/api && uv run pytest tests/unit

# Integration test qua ASGI + PostgreSQL test.
test-api-integration:
	cd apps/api && uv run pytest tests/integration

# E2E test qua uvicorn thật + PostgreSQL test.
test-api-e2e:
	cd apps/api && uv run pytest tests/e2e

# Coverage cho unit + integration (ngưỡng 85%, e2e không tính).
test-api-coverage:
	cd apps/api && uv run pytest tests/unit tests/integration --cov=src --cov-report=term-missing
# Database migrations
migration-new:
	$(COMPOSE_DEV) exec api-dev $(ALEMBIC) revision --autogenerate -m "$(message)"
migration-up:
	$(COMPOSE_DEV) exec api-dev $(ALEMBIC) upgrade head
migration-current:
	$(COMPOSE_DEV) exec api-dev $(ALEMBIC) current
migration-history:
	$(COMPOSE_DEV) exec api-dev $(ALEMBIC) history
migration-down:
	$(COMPOSE_DEV) exec api-dev $(ALEMBIC) downgrade $(revision)

# Seed dữ liệu nền
seed:
	$(COMPOSE_DEV) exec api-dev /opt/venv/bin/python -m src.infra.db.seed

# Kiểm tra và định dạng bằng ruff
check:
	uv run ruff check --fix
format:
	uv run ruff format
