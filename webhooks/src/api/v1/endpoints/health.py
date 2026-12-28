import logging

import httpx
from fastapi import APIRouter, Response, status
from src.core.config import settings
from src.db.redis import get_redis_client

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("")
async def health_check(response: Response):
    """Health check verifying Redis and backend API connectivity."""
    redis_ok = False
    backend_ok = False

    client = None
    try:
        client = get_redis_client()
        redis_ok = bool(await client.ping())
    except Exception as exc:
        logger.warning(f"Health check Redis failure: {exc}")
    finally:
        if client is not None:
            try:
                await client.aclose()
            except Exception:
                pass

    try:
        async with httpx.AsyncClient(timeout=3.0) as http_client:
            res = await http_client.get(f"{settings.BACKEND_INTERNAL_URL}/api/health")
            backend_ok = res.status_code == 200
    except Exception as exc:
        logger.warning(f"Health check backend failure: {exc}")

    all_ok = redis_ok and backend_ok
    if not all_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": "ok" if all_ok else "degraded",
        "service": "webhooks",
        "dependencies": {
            "redis": "ok" if redis_ok else "error",
            "backend": "ok" if backend_ok else "error",
        },
    }
