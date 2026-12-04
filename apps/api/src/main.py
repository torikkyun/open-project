from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.core.config import settings
from src.modules.audit.router import router as audit_router
from src.modules.auth.router import router as auth_router
from src.modules.email.router import router as email_router
from src.modules.projects.router import router as projects_router
from src.modules.roles.router import router as roles_router
from src.modules.storage.router import router as storage_router
from src.modules.users.router import router as users_router


def create_app() -> FastAPI:
    app = FastAPI(title="Project Manager API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    for router in (
        auth_router,
        users_router,
        roles_router,
        projects_router,
        storage_router,
        email_router,
        audit_router,
    ):
        app.include_router(router)
    return app


app = create_app()
