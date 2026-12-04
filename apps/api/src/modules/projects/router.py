from fastapi import APIRouter

from src.modules.auth.deps import SessionDep, SuperadminUser
from src.modules.projects import service
from src.modules.projects.schemas import ProjectRead, ProjectStats

router = APIRouter(prefix="/admin/projects", tags=["admin:projects"])


@router.get("", response_model=list[ProjectRead])
def list_projects(
    session: SessionDep, _: SuperadminUser, q: str | None = None
) -> list[ProjectRead]:
    return service.list_projects(session, q=q)


@router.get("/stats", response_model=ProjectStats)
def project_stats(session: SessionDep, _: SuperadminUser) -> ProjectStats:
    return service.stats(session)
