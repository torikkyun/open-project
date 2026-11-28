from fastapi import APIRouter

from src.modules.integrations.github import router as github_router
from src.modules.integrations.mcp import router as mcp_router

router = APIRouter()
router.include_router(github_router)
router.include_router(mcp_router)
