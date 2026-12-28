from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from src.core.security import hash_password
from src.models import Partner, Role, User, UserIdentity

INTERNAL_SECRET = "test-internal-secret"

@pytest.fixture(autouse=True)
def setup_env_secrets(monkeypatch):
    monkeypatch.setenv("INTERNAL_API_SECRET", INTERNAL_SECRET)
    monkeypatch.setenv("WEBHOOKS_SERVICE_URL", "http://localhost:8000")

def test_agent_register_forbidden_without_secret(client):
    payload = {
        "provider": "telegram",
        "provider_user_id": "123456",
        "full_name": "Tony Stark",
        "email": "tony@stark.com",
        "phone": "+525555555555",
        "role": "candidate"
    }
    response = client.post("/api/auth/agent-register", json=payload)
    assert response.status_code == 403
    assert response.json()["detail"] == "Forbidden"

@patch("src.api.v1.endpoints.auth.MailtrapMailer")
@patch("httpx.AsyncClient")
def test_agent_register_new_candidate_success(mock_async_client_cls, mock_mailer_cls, client, db_session):
    # Setup Mailtrap mock
    mock_mailer = MagicMock()
    mock_mailer.send_welcome_email.return_value = True
    mock_mailer_cls.return_value = mock_mailer

    # Setup httpx mock for the async context manager
    mock_client = MagicMock()
    mock_post = AsyncMock()
    mock_client.post = mock_post
    mock_client.__aenter__.return_value = mock_client
    mock_async_client_cls.return_value = mock_client

    # Setup roles
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    
    admin_role = Role(name="Admin", description="Admin role")
    db_session.add(admin_role)
    db_session.commit()

    # Setup admin user and identity so admin notification triggers
    admin_user = User(
        role_id=admin_role.id,
        full_name="Admin User",
        email="admin@example.com",
        password_hash=hash_password("adminsecret"),
        is_active=True
    )
    db_session.add(admin_user)
    db_session.commit()

    admin_identity = UserIdentity(
        user_id=admin_user.id,
        provider="telegram",
        provider_user_id="12345"
    )
    db_session.add(admin_identity)
    db_session.commit()

    payload = {
        "provider": "telegram",
        "provider_user_id": "999888",
        "full_name": "Peter Parker",
        "email": "peter.parker@dailybugle.com",
        "phone": "+521234567890",
        "role": "candidate"
    }

    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/agent-register", json=payload, headers=headers)
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "registered"
    assert data["password_sent_to_email"] is True
    assert data["user"]["full_name"] == "Peter Parker"
    assert data["user"]["role_name"] == "Candidate"
    
    # Verify User and Identity in database
    user = db_session.query(User).filter_by(email="peter.parker@dailybugle.com").first()
    assert user is not None
    assert user.phone == "+521234567890"

    identity = db_session.query(UserIdentity).filter_by(provider_user_id="999888").first()
    assert identity is not None
    assert identity.user_id == user.id

    # Verify mailer was called with generated password
    mock_mailer.send_welcome_email.assert_called_once()
    args, kwargs = mock_mailer.send_welcome_email.call_args
    assert kwargs["to_email"] == "peter.parker@dailybugle.com"
    assert kwargs["full_name"] == "Peter Parker"
    assert kwargs["role"] == "candidate"
    assert len(kwargs["password"]) >= 12

    # Verify admin notification was dispatched
    mock_post.assert_called_once()
    url = mock_post.call_args[0][0]
    assert "api/v1/notifications/admin" in url
    posted_json = mock_post.call_args[1]["json"]
    assert posted_json["chat_ids"] == ["12345"]
    assert "Peter Parker" in posted_json["message"]

@patch("src.api.v1.endpoints.auth.MailtrapMailer")
@patch("httpx.AsyncClient")
def test_agent_register_new_interviewer_success(mock_async_client_cls, mock_mailer_cls, client, db_session):
    mock_mailer = MagicMock()
    mock_mailer.send_welcome_email.return_value = True
    mock_mailer_cls.return_value = mock_mailer

    # Setup httpx mock
    mock_client = MagicMock()
    mock_post = AsyncMock()
    mock_client.post = mock_post
    mock_client.__aenter__.return_value = mock_client
    mock_async_client_cls.return_value = mock_client

    payload = {
        "provider": "telegram",
        "provider_user_id": "777666",
        "full_name": "Bruce Wayne",
        "email": "bruce@waynecorp.com",
        "phone": "+15551234567",
        "role": "interviewer",
        "company_name": "Wayne Enterprises"
    }

    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/agent-register", json=payload, headers=headers)
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "registered"
    assert data["user"]["role_name"] == "Interviewer"
    assert data["user"]["partner"]["name"] == "Wayne Enterprises"

    # Verify partner got created
    partner = db_session.query(Partner).filter_by(name="Wayne Enterprises").first()
    assert partner is not None

    user = db_session.query(User).filter_by(email="bruce@waynecorp.com").first()
    assert user is not None
    assert user.partner_id == partner.id

@patch("src.api.v1.endpoints.auth.MailtrapMailer")
@patch("httpx.AsyncClient")
def test_agent_register_existing_user_assoc_identity(mock_async_client_cls, mock_mailer_cls, client, db_session):
    # Setup httpx mock
    mock_client = MagicMock()
    mock_post = AsyncMock()
    mock_client.post = mock_post
    mock_client.__aenter__.return_value = mock_client
    mock_async_client_cls.return_value = mock_client

    # Create candidate role and user beforehand
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    existing_user = User(
        role_id=role.id,
        full_name="Clark Kent",
        email="clark@dailyplanet.com",
        phone="+524444444444",
        password_hash=hash_password("clarksecret"),
        is_active=True
    )
    db_session.add(existing_user)
    db_session.commit()

    payload = {
        "provider": "telegram",
        "provider_user_id": "111222",
        "full_name": "Clark Kent",
        "email": "clark@dailyplanet.com",
        "phone": "+524444444444",
        "role": "candidate"
    }

    headers = {"X-Internal-Secret": INTERNAL_SECRET}
    response = client.post("/api/auth/agent-register", json=payload, headers=headers)
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "already_registered"
    assert data["password_sent_to_email"] is False  # No new password generated/sent

    # Verify identity is now associated
    identity = db_session.query(UserIdentity).filter_by(provider_user_id="111222").first()
    assert identity is not None
    assert identity.user_id == existing_user.id
