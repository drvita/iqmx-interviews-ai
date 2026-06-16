import os
import time
import asyncio
import hmac
from fastapi import APIRouter, Request, BackgroundTasks, Header, HTTPException, status
from fastapi.concurrency import run_in_threadpool
from src.agents.chat.main import graph
from src.agents.chat.utils.llm import parse_llm_response
from src.db.redis import get_redis_client
from src.channels import get_channel

router = APIRouter()

async def debounce_and_process(
    chat_id: int,
    provider: str,
    provider_user_id: str,
    timestamp: str,
    wait_seconds: float
):
    """
    Background worker task that implements the debouncing queue logic.
    Sends periodic typing actions, checks if new messages arrived,
    and calls LangGraph with combined text if this is the final message in the sequence.
    """
    channel = get_channel(provider)
    
    # 1. Wait window with periodic typing indicator
    elapsed = 0.0
    interval = 10.0
    while elapsed < wait_seconds:
        try:
            await channel.send_typing(chat_id)
        except Exception as e:
            print(f"Error sending typing action to {provider}: {e}")
        
        sleep_time = min(interval, wait_seconds - elapsed)
        await asyncio.sleep(sleep_time)
        elapsed += sleep_time

    # 2. Verify if a newer message has arrived in Redis
    redis_client = get_redis_client()
    try:
        last_msg_key = f"last_msg:{provider}:{provider_user_id}"
        messages_key = f"messages:{provider}:{provider_user_id}"
        
        current_last = await redis_client.get(last_msg_key)
        if current_last != timestamp:
            # Another message arrived later, this task is obsolete.
            return
            
        # We are the latest task in the sequence. Process accumulated messages.
        raw_messages = await redis_client.lrange(messages_key, 0, -1)
        if not raw_messages:
            return
            
        # Clean Redis entries
        await redis_client.delete(messages_key, last_msg_key)
        
        # Concat messages chronologically (RPUSH inserts at the end, so order is correct)
        combined_text = "\n".join(raw_messages)
        
        # 3. Invoke LangGraph agent
        config = {"configurable": {"thread_id": f"{provider}_{provider_user_id}"}}
        inputs = {
            "messages": [("user", combined_text)],
            "provider": provider,
            "provider_user_id": provider_user_id
        }
        
        state = await run_in_threadpool(graph.invoke, inputs, config=config)
        messages = state.get("messages", [])
        if messages:
            last_msg = messages[-1]
            
            # Extract content from the message
            raw_content = ""
            if hasattr(last_msg, "content"):
                raw_content = last_msg.content
            elif isinstance(last_msg, dict):
                raw_content = last_msg.get("content", "")
            else:
                raw_content = str(last_msg)
                
            reply_text = parse_llm_response(raw_content)
            if not reply_text:
                reply_text = "Lo siento, no logré procesar tu mensaje. ¿Podrías intentar decírmelo de otra forma?"
            
            print(f"[{provider}] Reply text to {chat_id}: {reply_text}")
            await channel.send_message(chat_id, reply_text)
            
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Error in debounce_and_process: {e}")
    finally:
        await redis_client.close()

@router.post("/telegram")
async def webhook_telegram(request: Request, background_tasks: BackgroundTasks):
    """Webhook for Telegram"""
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

    from src.db.session import engine
    from sqlalchemy import text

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
