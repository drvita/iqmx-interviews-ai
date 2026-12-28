from .base import BaseChannel
from .telegram import TelegramChannel


class WhatsAppChannel(BaseChannel):
    """Stub channel class to represent WhatsApp communication gateway."""
    async def send_message(self, recipient_id: str, text: str) -> None:
        print(f"[WhatsApp Stub] Send message to {recipient_id}: {text}")

    async def send_typing(self, recipient_id: str) -> None:
        print(f"[WhatsApp Stub] Typing status for {recipient_id}")

def get_channel(provider: str) -> BaseChannel:
    """Returns the channel helper class for the requested provider."""
    provider_clean = provider.strip().lower()
    if provider_clean == "telegram":
        return TelegramChannel()
    elif provider_clean == "whatsapp":
        return WhatsAppChannel()
    raise ValueError(f"Provider '{provider}' is not supported.")

__all__ = [
    "BaseChannel",
    "TelegramChannel",
    "WhatsAppChannel",
    "get_channel"
]
