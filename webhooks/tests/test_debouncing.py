import pytest
import asyncio
from unittest.mock import patch, MagicMock, AsyncMock
from src.api.v1.endpoints.webhooks import debounce_and_process

# Mock Redis class to isolate tests from actual Redis instance
class MockRedis:
    def __init__(self):
        self.store = {}

    async def rpush(self, key, value):
        if key not in self.store:
            self.store[key] = []
        self.store[key].append(value)
        return len(self.store[key])

    async def set(self, key, value):
        self.store[key] = value
        return True

    async def get(self, key):
        return self.store.get(key)

    async def lrange(self, key, start, end):
        lst = self.store.get(key, [])
        return lst[start:] if end == -1 else lst[start:end+1]

    async def delete(self, *keys):
        for k in keys:
            if k in self.store:
                del self.store[k]
        return True

    async def close(self):
        pass

@pytest.mark.asyncio
async def test_debounce_and_process_success():
    redis_mock = MockRedis()
    provider = "telegram"
    user_id = "12345"
    chat_id = 98765
    timestamp = "100.0"
    
    # Populate mock Redis
    await redis_mock.rpush(f"messages:{provider}:{user_id}", "Hola")
    await redis_mock.rpush(f"messages:{provider}:{user_id}", "¿Cómo estás?")
    await redis_mock.set(f"last_msg:{provider}:{user_id}", timestamp)

    # Mock Channel client
    mock_channel = MagicMock()
    mock_channel.send_typing = AsyncMock()
    mock_channel.send_message = AsyncMock()

    # Mock LLM state response
    mock_response = MagicMock()
    mock_response.content = "Hola de vuelta, ¿en qué te puedo ayudar?"
    mock_state = {"messages": [mock_response]}

    with patch("src.api.v1.endpoints.webhooks.get_channel", return_value=mock_channel), \
         patch("src.api.v1.endpoints.webhooks.get_redis_client", return_value=redis_mock), \
         patch("src.api.v1.endpoints.webhooks.graph.invoke", return_value=mock_state):
         
        # Execute debouncing worker with a small wait window to run fast
        await debounce_and_process(
            chat_id=chat_id,
            provider=provider,
            provider_user_id=user_id,
            timestamp=timestamp,
            wait_seconds=0.1
        )

    # Verify typing was called
    mock_channel.send_typing.assert_called()
    # Verify the message was processed and sent to the channel
    mock_channel.send_message.assert_called_once_with(chat_id, "Hola de vuelta, ¿en qué te puedo ayudar?")
    # Verify Redis keys were deleted
    assert await redis_mock.get(f"last_msg:{provider}:{user_id}") is None
    assert await redis_mock.lrange(f"messages:{provider}:{user_id}", 0, -1) == []

@pytest.mark.asyncio
async def test_debounce_and_process_obsolete():
    redis_mock = MockRedis()
    provider = "telegram"
    user_id = "12345"
    chat_id = 98765
    timestamp = "100.0"
    newer_timestamp = "101.0"
    
    # Populate mock Redis
    await redis_mock.rpush(f"messages:{provider}:{user_id}", "Hola")
    await redis_mock.set(f"last_msg:{provider}:{user_id}", newer_timestamp) # A newer message set a new timestamp

    mock_channel = MagicMock()
    mock_channel.send_typing = AsyncMock()
    mock_channel.send_message = AsyncMock()

    with patch("src.api.v1.endpoints.webhooks.get_channel", return_value=mock_channel), \
         patch("src.api.v1.endpoints.webhooks.get_redis_client", return_value=redis_mock):
         
        # Execute debouncing worker for the old obsolete message
        await debounce_and_process(
            chat_id=chat_id,
            provider=provider,
            provider_user_id=user_id,
            timestamp=timestamp, # Old timestamp
            wait_seconds=0.1
        )

    # Obsolete task should NOT send a response message
    mock_channel.send_message.assert_not_called()
    # Redis entries should NOT be cleaned by the obsolete task
    assert await redis_mock.get(f"last_msg:{provider}:{user_id}") == newer_timestamp
    assert await redis_mock.lrange(f"messages:{provider}:{user_id}", 0, -1) == ["Hola"]
