import os

import httpx

from .base import BaseChannel


def format_to_legacy_markdown(text: str) -> str:
    """
    Converts standard Markdown (e.g. **bold**) to Telegram's legacy Markdown format.
    Telegram's legacy Markdown uses single asterisks (*bold*) for bold text.
    It also escapes underscores to prevent crash errors, and converts asterisk-based
    bullet lists to hyphen-based lists to prevent unmatched asterisks.
    """
    if not text:
        return text

    # 1. Convert bullet lists starting with "* " to "- " to avoid unmatched asterisk crashes
    lines = []
    for line in text.splitlines():
        stripped = line.lstrip()
        if stripped.startswith("* ") or stripped.startswith("*\t"):
            # Replace the first "*" with "-"
            line = line.replace("*", "-", 1)
        lines.append(line)
    text = "\n".join(lines)

    # 2. Escape underscores "_" since we only use asterisks for bold/italic.
    # Legacy Markdown crashes if there is an unmatched "_" anywhere in the text.
    text = text.replace("_", "\\_")

    # 3. Replace standard double asterisks with single asterisks for bold
    text = text.replace("**", "*")

    return text

class TelegramChannel(BaseChannel):
    def __init__(self):
        self.token = os.getenv("TELEGRAM_BOT_TOKEN")
        self.api_url = f"https://api.telegram.org/bot{self.token}" if self.token else None

    async def send_message(self, recipient_id: str, text: str) -> None:
        """Sends a message back to the Telegram chat using Legacy Markdown format."""
        if not self.api_url:
            print("TELEGRAM_BOT_TOKEN is not set.")
            return
        
        formatted_text = format_to_legacy_markdown(text)
        url = f"{self.api_url}/sendMessage"
        payload = {"chat_id": recipient_id, "text": formatted_text, "parse_mode": "Markdown"}
        
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(url, json=payload)
                if response.status_code != 200:
                    print(f"Telegram API returned error status {response.status_code}: {response.text}")
                response.raise_for_status()
            except Exception as e:
                print(f"Error sending message to Telegram: {e}")

    async def send_typing(self, recipient_id: str) -> None:
        """Triggers the typing status action in the Telegram chat."""
        if not self.api_url:
            return
        url = f"{self.api_url}/sendChatAction"
        payload = {"chat_id": recipient_id, "action": "typing"}
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(url, json=payload)
                response.raise_for_status()
            except Exception as e:
                print(f"Error sending typing action to Telegram: {e}")
