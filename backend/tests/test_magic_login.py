import hashlib
import hmac
import json
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import pytest
from src.core.security import hash_password
from src.models import Role, User
from src.models import Session as UserSession


# A clean, in-memory async mock client to match `async with redis_client as client` pattern
class FakeRedis:
    def __init__(self):
        self.store = {}

    async def get(self, key):
        return self.store.get(key)

    async def delete(self, key):
        if key in self.store:
            del self.store[key]
            return 1
        return 0

    async def setex(self, key, ttl, value):
        self.store[key] = value
        return True

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        pass

@pytest.fixture
def mock_redis():
    fake = FakeRedis()
    with patch("src.api.v1.endpoints.auth.get_redis_client", return_value=fake):
        yield fake

# Test-specific secrets
INTERNAL_SECRET = "test-internal-secret"
MAGIC_LINK_SECRET = "test-magic-link-secret"

@pytest.fixture(autouse=True)
def setup_env_secrets(monkeypatch):
    monkeypatch.setenv("INTERNAL_API_SECRET", INTERNAL_SECRET)
    monkeypatch.setenv("MAGIC_LINK_SECRET", MAGIC_LINK_SECRET)

def create_magic_token_payload(user_id: int, email: str, expires_in_minutes: int = 15, invalid_sig: bool = False):
    exp = (datetime.now(timezone.utc) + timedelta(minutes=expires_in_minutes)).timestamp()
    payload = {
        "user_id": user_id,
        "email": email,
        "identity_id": 99,
        "provider": "telegram",
        "exp": exp
    }
    
    msg = json.dumps(payload, sort_keys=True).encode()
    if invalid_sig:
        sig = "invalid_signature_hash_value"
    else:
        sig = hmac.new(MAGIC_LINK_SECRET.encode(), msg, hashlib.sha256).hexdigest()
        
    payload["sig"] = sig
    return payload

def test_magic_login_success(client, db_session, mock_redis):
    # 1. Setup role and user
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()
    
    user = User(
        role_id=role.id,
        full_name="Diana Prince",
        email="diana.prince@example.com",
        password_hash=hash_password("securepassword"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    # 2. Generate and store payload in mock Redis
    token = str(uuid.uuid4())
    payload = create_magic_token_payload(user.id, user.email)
    mock_redis.store[f"magic:{token}"] = json.dumps(payload)

    # 3. Post to endpoint
    headers = {
        "X-Internal-Secret": INTERNAL_SECRET,
        "x-forwarded-for": "192.168.1.50",
        "user-agent": "TelegramBotBrowser/1.0"
    }
    response = client.post("/api/auth/magic-login", json={"token": token}, headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

    # 4. Verify token was deleted from Redis (single-use)
    assert f"magic:{token}" not in mock_redis.store

    # 5. Verify Session log record in DB
    db_sess = db_session.query(UserSession).filter(UserSession.user_id == user.id).first()
    assert db_sess is not None
    assert db_sess.ip_address == "192.168.1.50"
    assert db_sess.user_agent == "TelegramBotBrowser/1.0"
    assert db_sess.token == data["access_token"]

def test_magic_login_forbidden_without_secret(client):
    response = client.post("/api/auth/magic-login", json={"token": "some-token"})
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"

def test_magic_login_invalid_or_missing_redis_token(client, mock_redis):
    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/magic-login", json={"token": "non-existent-token"}, headers=headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired access link"

def test_magic_login_invalid_hmac_signature(client, db_session, mock_redis):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()
    
    user = User(
        role_id=role.id,
        full_name="Diana Prince",
        email="diana.prince@example.com",
        password_hash=hash_password("securepassword"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    token = str(uuid.uuid4())
    payload = create_magic_token_payload(user.id, user.email, invalid_sig=True)
    mock_redis.store[f"magic:{token}"] = json.dumps(payload)

    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/magic-login", json={"token": token}, headers=headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired access link"

def test_magic_login_expired_token(client, db_session, mock_redis):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()
    
    user = User(
        role_id=role.id,
        full_name="Diana Prince",
        email="diana.prince@example.com",
        password_hash=hash_password("securepassword"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    token = str(uuid.uuid4())
    # Generate token already expired by 10 minutes
    payload = create_magic_token_payload(user.id, user.email, expires_in_minutes=-10)
    mock_redis.store[f"magic:{token}"] = json.dumps(payload)

    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/magic-login", json={"token": token}, headers=headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired access link"

def test_magic_login_inactive_user(client, db_session, mock_redis):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()
    
    user = User(
        role_id=role.id,
        full_name="Diana Prince",
        email="diana.prince@example.com",
        password_hash=hash_password("securepassword"),
        is_active=False  # User is inactive!
    )
    db_session.add(user)
    db_session.commit()

    token = str(uuid.uuid4())
    payload = create_magic_token_payload(user.id, user.email)
    mock_redis.store[f"magic:{token}"] = json.dumps(payload)

    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/magic-login", json={"token": token}, headers=headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired access link"
