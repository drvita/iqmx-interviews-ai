import os
import hmac
from fastapi import APIRouter, Request, Header, HTTPException, status
from src.db.session import engine
from sqlalchemy import text

router = APIRouter()

@router.delete("/internal/delete-thread")
async def delete_thread_checkpoints(
    request: Request,
    x_internal_secret: str | None = Header(None, alias="X-Internal-Secret")
):
    """
    Internal endpoint to purge all LangGraph checkpoint data for a given thread_id.
    Called by the backend after a user identity is deleted.
    """
    internal_secret = os.getenv("INTERNAL_API_SECRET", "super-secret-key-change-it-in-production")
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, internal_secret):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden"
        )

    data = await request.json()
    thread_id = data.get("thread_id")
    if not thread_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="thread_id is required"
        )

    try:
        with engine.connect() as conn:
            with conn.begin():
                conn.execute(text("DELETE FROM checkpoint_writes WHERE thread_id = :tid"), {"tid": thread_id})
                conn.execute(text("DELETE FROM checkpoint_blobs WHERE thread_id = :tid"), {"tid": thread_id})
                conn.execute(text("DELETE FROM checkpoints WHERE thread_id = :tid"), {"tid": thread_id})

        return {"deleted": True, "thread_id": thread_id}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
