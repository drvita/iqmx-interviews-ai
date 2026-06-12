import os
import httpx
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from src.agents.candidate.main import graph
from src.agents.candidate.utils.llm import parse_llm_response

router = APIRouter()

async def send_telegram_message(chat_id: int, text: str):
    """Sends a text message back to the Telegram chat"""
    token = os.getenv("TELEGRAM_BOT_TOKEN")
    if not token:
        print("TELEGRAM_BOT_TOKEN is not set.")
        return
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {"chat_id": chat_id, "text": text}
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(url, json=payload)
            response.raise_for_status()
        except Exception as e:
            print(f"Error sending message to Telegram: {e}")

@router.post("/telegram")
async def webhook_telegram(request: Request):
    """Webhook for Telegram"""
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
    
    # 5. Invoke LangGraph candidate agent
    config = {"configurable": {"thread_id": f"telegram_{provider_user_id}"}}
    inputs = {
        "messages": [("user", text)],
        "provider": provider,
        "provider_user_id": provider_user_id
    }
    
    try:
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
            print("Reply text: ", reply_text)
            await send_telegram_message(chat_id, reply_text)
            return {"status": "ok", "response": reply_text}
                
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"status": "error", "detail": str(e)}
        
    return {"status": "ok"}
