from fastapi import APIRouter

from src.modules.auth.router import router as auth_router
from src.modules.integrations.router import router as integrations_router
from src.modules.labels.router import router as labels_router
from src.modules.notifications.router import router as notifications_router
from src.modules.projects.router import router as projects_router
from src.modules.statuses.router import router as statuses_router
from src.modules.tasks.checklists import router as checklists_router
from src.modules.tasks.feed import router as feed_router
from src.modules.tasks.links import router as links_router
from src.modules.tasks.router import router as tasks_router
from src.modules.users.router import router as users_router
from src.modules.views.router import router as views_router

router = APIRouter()
router.include_router(auth_router)
router.include_router(users_router)
router.include_router(projects_router)
router.include_router(tasks_router)
router.include_router(links_router)
router.include_router(checklists_router)
router.include_router(feed_router)
router.include_router(statuses_router)
router.include_router(labels_router)
router.include_router(views_router)
router.include_router(notifications_router)
router.include_router(integrations_router)
