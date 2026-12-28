from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from src.core.config import Settings


def test_backend_health_ok(client):
    fake_redis = MagicMock()
    fake_redis.ping = AsyncMock(return_value=True)
    fake_redis.aclose = AsyncMock()

    with (
        patch("src.api.v1.endpoints.health.check_connection", return_value=True),
        patch("src.api.v1.endpoints.health.get_redis_client", return_value=fake_redis),
    ):
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_backend_health_degraded_when_redis_down(client):
    fake_redis = MagicMock()
    fake_redis.ping = AsyncMock(side_effect=ConnectionError("down"))
    fake_redis.aclose = AsyncMock()

    with (
        patch("src.api.v1.endpoints.health.check_connection", return_value=True),
        patch("src.api.v1.endpoints.health.get_redis_client", return_value=fake_redis),
    ):
        response = client.get("/api/health")

    assert response.status_code == 503
    assert response.json()["status"] == "degraded"
    assert response.json()["dependencies"]["redis"] == "error"


def test_backend_production_guard_rejects_default_secrets(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("JWT_SECRET", raising=False)
    monkeypatch.delenv("INTERNAL_API_SECRET", raising=False)
    monkeypatch.delenv("MAGIC_LINK_SECRET", raising=False)

    with pytest.raises(ValueError, match="JWT_SECRET"):
        Settings().validate()


def test_backend_production_guard_rejects_wildcard_cors(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("JWT_SECRET", "strong-jwt")
    monkeypatch.setenv("INTERNAL_API_SECRET", "strong-internal")
    monkeypatch.setenv("MAGIC_LINK_SECRET", "strong-magic")
    monkeypatch.setenv("CORS_ORIGINS", "*")

    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        Settings().validate()
