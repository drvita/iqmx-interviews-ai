from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from src.core.config import Settings
from src.main import app


def test_webhooks_health_ok():
    fake_redis = MagicMock()
    fake_redis.ping = AsyncMock(return_value=True)
    fake_redis.aclose = AsyncMock()

    fake_res = MagicMock()
    fake_res.status_code = 200

    fake_http = MagicMock()
    fake_http.__aenter__ = AsyncMock(return_value=fake_http)
    fake_http.__aexit__ = AsyncMock(return_value=False)
    fake_http.get = AsyncMock(return_value=fake_res)

    client = TestClient(app)
    with (
        patch("src.api.v1.endpoints.health.get_redis_client", return_value=fake_redis),
        patch("src.api.v1.endpoints.health.httpx.AsyncClient", return_value=fake_http),
    ):
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_webhooks_health_degraded_when_backend_down():
    fake_redis = MagicMock()
    fake_redis.ping = AsyncMock(return_value=True)
    fake_redis.aclose = AsyncMock()

    fake_http = MagicMock()
    fake_http.__aenter__ = AsyncMock(return_value=fake_http)
    fake_http.__aexit__ = AsyncMock(return_value=False)
    fake_http.get = AsyncMock(side_effect=RuntimeError("unreachable"))

    client = TestClient(app)
    with (
        patch("src.api.v1.endpoints.health.get_redis_client", return_value=fake_redis),
        patch("src.api.v1.endpoints.health.httpx.AsyncClient", return_value=fake_http),
    ):
        response = client.get("/api/health")

    assert response.status_code == 503
    assert response.json()["dependencies"]["backend"] == "error"


def test_webhooks_production_guard_rejects_wildcard_cors(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("INTERNAL_API_SECRET", "strong-internal")
    monkeypatch.setenv("TELEGRAM_WEBHOOK_SECRET", "strong-tg")
    monkeypatch.setenv("CORS_ORIGINS", "*")

    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        Settings().validate()
