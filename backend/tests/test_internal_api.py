import json
from unittest.mock import AsyncMock, MagicMock, patch

from src.core.config import settings
from src.models.partner import Partner
from src.models.role import Role
from src.models.user import User
from src.models.user_identity import UserIdentity

INTERNAL_SECRET = "test-secret-123"
AUTH_HEADERS = {"X-Internal-Secret": INTERNAL_SECRET}

INTERNAL_PATHS = [
    ("GET", "/api/v1/internal/users/by-identity?provider=telegram&provider_user_id=1"),
    ("POST", "/api/v1/internal/users/register-candidate"),
    ("POST", "/api/v1/internal/users/register-interviewer"),
    ("POST", "/api/v1/internal/users/complete-profile"),
    ("POST", "/api/v1/internal/users/link-identity"),
    ("POST", "/api/v1/internal/users/link-admin"),
    ("POST", "/api/v1/internal/users/magic-link"),
    ("GET", "/api/v1/internal/job-profiles/match?provider=telegram&provider_user_id=1"),
    ("GET", "/api/v1/internal/job-profiles/by-interviewer?provider=telegram&provider_user_id=1"),
    ("GET", "/api/v1/internal/interviews/notifications?email=test@example.com"),
]


def _ensure_role(db_session, name: str) -> Role:
    role = db_session.query(Role).filter(Role.name.ilike(name)).first()
    if not role:
        role = Role(name=name, description=f"{name} role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)
    return role


def test_internal_endpoints_reject_missing_secret(client):
    for method, path in INTERNAL_PATHS:
        response = client.request(method, path, json={})
        assert response.status_code == 403, f"{method} {path} expected 403, got {response.status_code}"


def test_internal_endpoints_reject_invalid_secret(client):
    headers = {"X-Internal-Secret": "wrong-secret"}
    for method, path in INTERNAL_PATHS:
        response = client.request(method, path, headers=headers, json={})
        assert response.status_code == 403, f"{method} {path} expected 403, got {response.status_code}"


def test_internal_by_identity_authorized_returns_none(client):
    with patch.object(type(settings), "INTERNAL_API_SECRET", new=INTERNAL_SECRET):
        response = client.get(
            "/api/v1/internal/users/by-identity",
            params={"provider": "telegram", "provider_user_id": "nonexistent"},
            headers=AUTH_HEADERS,
        )
    assert response.status_code == 200
    assert response.json() == {"user": None}


def test_link_identity_rejects_admin_and_cross_user_rebind(client, db_session):
    admin_role = _ensure_role(db_session, "Admin")
    cand_role = _ensure_role(db_session, "Candidate")

    admin = User(
        role_id=admin_role.id,
        full_name="Admin User",
        email="admin_internal@example.com",
        password_hash="hash",
        is_active=True,
    )
    cand1 = User(
        role_id=cand_role.id,
        full_name="Cand One",
        email="cand1@example.com",
        password_hash="hash",
        is_active=True,
    )
    cand2 = User(
        role_id=cand_role.id,
        full_name="Cand Two",
        email="cand2@example.com",
        password_hash="hash",
        is_active=True,
    )
    db_session.add_all([admin, cand1, cand2])
    db_session.commit()

    db_session.add(UserIdentity(user_id=cand1.id, provider="telegram", provider_user_id="tg-cand1"))
    db_session.commit()

    with patch.object(type(settings), "INTERNAL_API_SECRET", new=INTERNAL_SECRET):
        r_admin = client.post(
            "/api/v1/internal/users/link-identity",
            json={"email": "admin_internal@example.com", "provider": "telegram", "provider_user_id": "tg-adm"},
            headers=AUTH_HEADERS,
        )
        r_rebind = client.post(
            "/api/v1/internal/users/link-identity",
            json={"email": "cand2@example.com", "provider": "telegram", "provider_user_id": "tg-cand1"},
            headers=AUTH_HEADERS,
        )
        r_ok = client.post(
            "/api/v1/internal/users/link-identity",
            json={"email": "cand2@example.com", "provider": "telegram", "provider_user_id": "tg-cand2"},
            headers=AUTH_HEADERS,
        )

    assert r_admin.json()["status"] == "error"
    assert r_rebind.json()["status"] == "error"
    assert r_ok.json()["status"] == "linked"


def test_register_interviewer_does_not_overwrite_existing_user_role(client, db_session):
    admin_role = _ensure_role(db_session, "Admin")
    cand_role = _ensure_role(db_session, "Candidate")
    partner = Partner(name="Original Co", is_active=True)
    db_session.add(partner)
    db_session.commit()

    admin = User(
        role_id=admin_role.id,
        full_name="Existing Admin",
        email="existing_admin@example.com",
        password_hash="hash",
        is_active=True,
    )
    cand = User(
        role_id=cand_role.id,
        partner_id=partner.id,
        full_name="Existing Cand",
        email="existing_cand@example.com",
        password_hash="hash",
        is_active=True,
    )
    db_session.add_all([admin, cand])
    db_session.commit()

    with patch.object(type(settings), "INTERNAL_API_SECRET", new=INTERNAL_SECRET):
        r_admin = client.post(
            "/api/v1/internal/users/register-interviewer",
            json={
                "full_name": "Attacker",
                "email": "existing_admin@example.com",
                "phone": "5500000001",
                "company_name": "Evil Co",
                "provider": "telegram",
                "provider_user_id": "tg-evil",
            },
            headers=AUTH_HEADERS,
        )
        r_cand = client.post(
            "/api/v1/internal/users/register-interviewer",
            json={
                "full_name": "Existing Cand",
                "email": "existing_cand@example.com",
                "phone": "5500000002",
                "company_name": "Other Co",
                "provider": "telegram",
                "provider_user_id": "tg-cand-int",
            },
            headers=AUTH_HEADERS,
        )

    assert r_admin.json()["status"] == "error"
    assert r_cand.json()["status"] == "already_registered"
    db_session.refresh(cand)
    assert cand.role_id == cand_role.id
    assert cand.partner_id == partner.id


def test_link_admin_constant_time_and_lockout(client, db_session):
    admin_role = _ensure_role(db_session, "Admin")
    admin = User(
        role_id=admin_role.id,
        full_name="Admin Lockout",
        email="admin_lockout@example.com",
        password_hash="hash",
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()

    fake_redis = MagicMock()
    fake_redis.get = AsyncMock(
        side_effect=lambda k: "ABCDE" if f"user:{admin.id}" in k else json.dumps({"attempts": 1})
    )
    fake_redis.delete = AsyncMock()
    fake_redis.ttl = AsyncMock(return_value=300)
    fake_redis.setex = AsyncMock()

    with (
        patch.object(type(settings), "INTERNAL_API_SECRET", new=INTERNAL_SECRET),
        patch("src.api.v1.endpoints.internal.get_redis_client", return_value=fake_redis),
    ):
        r_lock = client.post(
            "/api/v1/internal/users/link-admin",
            json={
                "email": "admin_lockout@example.com",
                "code": "WRONG",
                "provider": "telegram",
                "provider_user_id": "tg-lock",
            },
            headers=AUTH_HEADERS,
        )
    assert r_lock.json()["status"] == "error"
    assert "bloqueado" in r_lock.json()["message"].lower()
    assert fake_redis.delete.await_count == 2


def test_magic_link_omits_raw_token_and_complete_profile_validates_date(client, db_session):
    cand_role = _ensure_role(db_session, "Candidate")
    user = User(
        role_id=cand_role.id,
        full_name="Magic User",
        email="magic_internal@example.com",
        password_hash="hash",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.add(UserIdentity(user_id=user.id, provider="telegram", provider_user_id="tg-magic"))
    db_session.commit()

    fake_redis = MagicMock()
    fake_redis.setex = AsyncMock()

    with (
        patch.object(type(settings), "INTERNAL_API_SECRET", new=INTERNAL_SECRET),
        patch("src.api.v1.endpoints.internal.get_redis_client", return_value=fake_redis),
    ):
        r_magic = client.post(
            "/api/v1/internal/users/magic-link",
            json={"provider": "telegram", "provider_user_id": "tg-magic"},
            headers=AUTH_HEADERS,
        )
        r_bad_date = client.post(
            "/api/v1/internal/users/complete-profile",
            json={
                "provider": "telegram",
                "provider_user_id": "tg-magic",
                "birth_date": "not-a-date",
                "gender": "male",
            },
            headers=AUTH_HEADERS,
        )

    assert r_magic.status_code == 200
    assert "url" in r_magic.json()
    assert "token" not in r_magic.json()
    assert r_bad_date.status_code == 400
