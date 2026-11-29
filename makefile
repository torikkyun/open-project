.PHONY: docker-dev docker-dev-build docker-test test-api test-api-unit test-api-integration test-api-e2e test-api-coverage test-web-e2e migration-new migration-up migration-current migration-history migration-down seed check format

COMPOSE_DEV := docker compose -f docker/compose.dev.yml
COMPOSE_TEST := docker compose -f docker/compose.test.yml
ALEMBIC := /opt/venv/bin/alembic

docker-dev:
	$(COMPOSE_DEV) up -d
docker-dev-build:
	$(COMPOSE_DEV) up -d --build
docker-test:
	$(COMPOSE_TEST) up -d --build

test-api:
	cd apps/api && uv run pytest

test-api-unit:
	cd apps/api && uv run pytest tests/unit

test-api-integration:
	cd apps/api && uv run pytest tests/integration

test-api-e2e:
	cd apps/api && uv run pytest tests/e2e

# E2E frontend chạy thật: PostgreSQL test + uvicorn + vite dev. Seed DB test qua
# apps/api/tests/support/e2e_web.py trước mỗi lượt.
test-web-e2e:
	$(COMPOSE_TEST) up -d
	cd apps/web && pnpm test:e2e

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
