import hmac
import logging
import os
import time

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, status
from src.core.config import settings
from src.db.redis import get_redis_client
from src.services.debouncer import debounce_and_process

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/telegram")
async def webhook_telegram(request: Request, background_tasks: BackgroundTasks):
    """Webhook for Telegram with secret token verification"""
    # Verify Telegram X-Telegram-Bot-Api-Secret-Token header
    telegram_secret = settings.TELEGRAM_WEBHOOK_SECRET
    client_token = request.headers.get("X-Telegram-Bot-Api-Secret-Token")
    
    if settings.APP_ENV == "production":
        if not client_token or not hmac.compare_digest(client_token, telegram_secret):
            logger.warning("Rejected unauthorized Telegram webhook request (token mismatch/missing).")
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Forbidden: Invalid webhook secret token"
            )
    else:
        # In development, only validate if secret is configured
        if telegram_secret:
            if not client_token or not hmac.compare_digest(client_token, telegram_secret):
                logger.warning("Rejected Telegram webhook request in dev (token mismatch).")
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Forbidden: Invalid webhook secret token"
                )
        else:
            logger.warning("TELEGRAM_WEBHOOK_SECRET is not configured. Webhook request permitted without validation.")

    try:
        data = await request.json()
        print("Data:", data)
        
        # 1. Extract message
        message = data.get("message")
        if not message:
            return {"status": "ignored", "reason": "no message key"}
            
        # 2. Extract user and check if bot
        from_user = message.get("from")
        if not from_user:
            return {"status": "ignored", "reason": "no from user"}
            
        if from_user.get("is_bot"):
            return {"status": "ignored", "reason": "ignored bot user"}
            
        # 3. Extract text message
        text = message.get("text")
        if not text:
            return {"status": "ignored", "reason": "not a text message"}
            
        # 4. Extract chat ID and user details
        chat_id = message["chat"]["id"]
        provider = "telegram"
        provider_user_id = str(from_user["id"])
        
        # 5. Connect to Redis, push the message, and update last message timestamp
        redis_client = get_redis_client()
        timestamp = str(time.time())
        
        messages_key = f"messages:{provider}:{provider_user_id}"
        last_msg_key = f"last_msg:{provider}:{provider_user_id}"
        
        try:
            await redis_client.rpush(messages_key, text)
            await redis_client.set(last_msg_key, timestamp)
        finally:
            await redis_client.close()
            
        # 6. Retrieve wait time from environment configuration
        try:
            wait_seconds = float(os.getenv("DEBOUNCE_WAIT_SECONDS", "20"))
        except ValueError:
            wait_seconds = 20.0
        
        # 7. Queue the background processing task
        background_tasks.add_task(
            debounce_and_process,
            chat_id=chat_id,
            provider=provider,
            provider_user_id=provider_user_id,
            timestamp=timestamp,
            wait_seconds=wait_seconds
        )
        
        return {"status": "queued", "chat_id": chat_id, "provider_user_id": provider_user_id}
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Error handling Telegram webhook: {e}")
        return {"status": "error", "reason": "internal_error", "details": str(e)}
