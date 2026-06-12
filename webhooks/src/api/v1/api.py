from fastapi import APIRouter
from src.api.v1.endpoints import webhooks

api_router = APIRouter()
api_router.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])
