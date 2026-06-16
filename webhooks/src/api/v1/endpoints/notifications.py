import os
import hmac
from fastapi import APIRouter, Request, Header, HTTPException, status
from src.channels import get_channel

router = APIRouter()

@router.post("/notifications/admin")
async def send_admin_notification(
    request: Request,
    x_internal_secret: str | None = Header(None, alias="X-Internal-Secret")
):
    """
    Internal endpoint to forward admin notifications from backend to the telegram bot channels.
    """
    internal_secret = os.getenv("INTERNAL_API_SECRET", "super-secret-key-change-it-in-production")
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, internal_secret):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden"
        )
        
    try:
        data = await request.json()
        chat_ids = data.get("chat_ids", [])
        message = data.get("message", "")
        
        if not chat_ids or not message:
            return {"status": "ignored", "reason": "Missing chat_ids or message"}
            
        channel = get_channel("telegram")
        for chat_id in chat_ids:
            try:
                await channel.send_message(int(chat_id), message)
            except Exception as e:
                print(f"Error sending admin notification to {chat_id}: {e}")
                
        return {"status": "success"}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
