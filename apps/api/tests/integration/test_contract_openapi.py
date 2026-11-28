import yaml

from src.main import app
from tests.support.paths import PROJECT_ROOT

CONTRACT = PROJECT_ROOT / "docs" / "openapi.yaml"


def contract() -> dict:
    return yaml.safe_load(CONTRACT.read_text(encoding="utf-8"))


def test_contract_paths_match_fastapi() -> None:
    document = contract()
    base = document["servers"][0]["url"].rstrip("/")
    generated = app.openapi()["paths"]
    missing: list[str] = []
    for path, operations in document["paths"].items():
        full_path = f"{base}{path}"
        for method in operations:
            if method == "parameters":
                continue
            if full_path not in generated or method.lower() not in generated[full_path]:
                missing.append(f"{method.upper()} {full_path}")
    assert not missing, f"Thiếu endpoint trong FastAPI: {missing}"


def test_contract_key_schemas_exist_with_fields() -> None:
    document = contract()
    schemas = app.openapi()["components"]["schemas"]
    names = [
        "ProjectStatusRead",
        "LabelRead",
        "TaskRead",
        "TaskSummary",
        "TaskLinkRead",
        "ChecklistRead",
        "ChecklistItemRead",
        "CommentRead",
        "TaskEventRead",
        "TaskFeedItem",
        "WatcherRead",
        "NotificationRead",
        "ProjectViewRead",
        "MyTaskRead",
    ]
    for name in names:
        assert name in schemas, f"FastAPI thiếu schema {name}"
        contract_schema = document["components"]["schemas"][name]
        required = set(contract_schema.get("required", []))
        generated_props = set(schemas[name].get("properties", {}))
        assert required <= generated_props, (
            f"{name}: contract yêu cầu {sorted(required - generated_props)}"
        )


def test_contract_documents_auth_and_errors() -> None:
    document = contract()
    assert document["openapi"].startswith("3.1")
    assert document["servers"][0]["url"] == "/api/v1"
    assert "cookieAuth" in document["components"]["securitySchemes"]
    assert "bearerAuth" in document["components"]["securitySchemes"]


def test_generated_operation_ids_are_unique() -> None:
    generated = app.openapi()["paths"]
    methods = {"get", "post", "put", "patch", "delete"}
    operation_ids = [
        operation["operationId"]
        for operations in generated.values()
        for method, operation in operations.items()
        if method in methods
    ]
    assert operation_ids
    assert len(operation_ids) == len(set(operation_ids))


def test_generated_openapi_exposes_core_routes() -> None:
    paths = app.openapi()["paths"]
    assert {
        "/api/v1/auth/login",
        "/api/v1/auth/refresh",
        "/api/v1/users/me",
        "/api/v1/projects",
        "/api/v1/projects/{project_id}/tasks",
        "/api/v1/notifications",
        "/api/v1/mcp",
        "/api/v1/integrations/github/webhook",
    } <= set(paths)
