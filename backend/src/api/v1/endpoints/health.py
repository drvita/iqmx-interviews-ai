import logging

from fastapi import APIRouter, Response, status
from src.db.redis import get_redis_client
from src.db.session import check_connection

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("")
async def health_check(response: Response):
    """Health check verifying PostgreSQL and Redis connectivity."""
    db_ok = check_connection()
    redis_ok = False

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

    all_ok = db_ok and redis_ok
    if not all_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": "ok" if all_ok else "degraded",
        "service": "backend",
        "dependencies": {
            "database": "ok" if db_ok else "error",
            "redis": "ok" if redis_ok else "error",
        },
    }
