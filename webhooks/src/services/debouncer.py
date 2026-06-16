import os
import time
import asyncio
from fastapi.concurrency import run_in_threadpool
from src.agents.chat.main import graph
from src.agents.chat.utils.llm import parse_llm_response
from src.db.redis import get_redis_client
from src.channels import get_channel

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
