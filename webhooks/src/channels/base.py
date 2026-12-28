from abc import ABC, abstractmethod


class BaseChannel(ABC):
    @abstractmethod
    async def send_message(self, recipient_id: str, text: str) -> None:
        """Sends a text message to the recipient."""
        pass

    @abstractmethod
    async def send_typing(self, recipient_id: str) -> None:
        """Sends a typing action or status notification to the recipient."""
        pass
