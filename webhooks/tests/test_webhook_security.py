import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, AsyncMock
from src.main import app
from src.core.config import settings

client = TestClient(app)

def test_telegram_webhook_no_secret_token_dev():
    """
    In development, if TELEGRAM_WEBHOOK_SECRET is not set, requests are allowed without validation.
    """
    with patch.dict("os.environ", {"APP_ENV": "development", "TELEGRAM_WEBHOOK_SECRET": ""}), \
         patch("src.api.v1.endpoints.webhooks.get_redis_client") as mock_redis:
         
        # Mock redis client rpush/set/close as AsyncMock
        redis_instance = AsyncMock()
        mock_redis.return_value = redis_instance
        
        payload = {
            "update_id": 12345,
            "message": {
                "message_id": 1,
                "from": {"id": 999, "is_bot": False, "first_name": "Alice"},
                "chat": {"id": 999, "type": "private"},
                "text": "Hello bot"
            }
        }
        
        response = client.post("/api/webhooks/telegram", json=payload)
        # Should proceed to debouncer/redis instead of blocking with 403
        assert response.status_code == 200
        assert response.json()["status"] == "queued"


def test_telegram_webhook_with_secret_token_dev():
    """
    In development, if TELEGRAM_WEBHOOK_SECRET is set, it must match.
    """
    with patch.dict("os.environ", {"APP_ENV": "development", "TELEGRAM_WEBHOOK_SECRET": "my_dev_secret_token"}), \
         patch("src.api.v1.endpoints.webhooks.get_redis_client") as mock_redis:
         
        redis_instance = AsyncMock()
        mock_redis.return_value = redis_instance
        
        payload = {
            "update_id": 12345,
            "message": {
                "message_id": 1,
                "from": {"id": 999, "is_bot": False, "first_name": "Alice"},
                "chat": {"id": 999, "type": "private"},
                "text": "Hello bot"
            }
        }
        
        # 1. Test call without header -> should fail 403
        response = client.post("/api/webhooks/telegram", json=payload)
        assert response.status_code == 403
        assert response.json()["detail"] == "Forbidden: Invalid webhook secret token"
        
        # 2. Test call with wrong header -> should fail 403
        response = client.post(
            "/api/webhooks/telegram", 
            json=payload, 
            headers={"X-Telegram-Bot-Api-Secret-Token": "wrong_token"}
        )
        assert response.status_code == 403
        
        # 3. Test call with correct header -> should pass
        response = client.post(
            "/api/webhooks/telegram", 
            json=payload, 
            headers={"X-Telegram-Bot-Api-Secret-Token": "my_dev_secret_token"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "queued"


def test_telegram_webhook_production():
    """
    In production, validation is mandatory and must match the configured TELEGRAM_WEBHOOK_SECRET.
    """
    with patch.dict("os.environ", {"APP_ENV": "production", "TELEGRAM_WEBHOOK_SECRET": "my_production_secret_token"}), \
         patch("src.api.v1.endpoints.webhooks.get_redis_client") as mock_redis:
         
        redis_instance = AsyncMock()
        mock_redis.return_value = redis_instance
        
        payload = {
            "update_id": 12345,
            "message": {
                "message_id": 1,
                "from": {"id": 999, "is_bot": False, "first_name": "Alice"},
                "chat": {"id": 999, "type": "private"},
                "text": "Hello bot"
            }
        }
        
        # 1. Without header -> 403
        response = client.post("/api/webhooks/telegram", json=payload)
        assert response.status_code == 403
        
        # 2. With wrong header -> 403
        response = client.post(
            "/api/webhooks/telegram", 
            json=payload, 
            headers={"X-Telegram-Bot-Api-Secret-Token": "bad_token"}
        )
        assert response.status_code == 403
        
        # 3. With correct header -> 200 queued
        response = client.post(
            "/api/webhooks/telegram", 
            json=payload, 
            headers={"X-Telegram-Bot-Api-Secret-Token": "my_production_secret_token"}
        )
        assert response.status_code == 200
        assert response.json()["status"] == "queued"
