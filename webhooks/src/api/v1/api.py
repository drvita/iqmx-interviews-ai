from fastapi import APIRouter
from src.api.v1.endpoints import webhooks, notifications, internal

api_router = APIRouter()
api_router.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])
api_router.include_router(notifications.router, prefix="/webhooks", tags=["notifications"])
api_router.include_router(internal.router, prefix="/webhooks", tags=["internal"])
