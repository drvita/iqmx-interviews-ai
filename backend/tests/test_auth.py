import pytest
import jwt
from src.models import Role, User
from src.core.security import hash_password, SECRET_KEY, ALGORITHM

def test_login_success(client, db_session):
    # 1. Setup role and user
    role = Role(name="Interviewer", description="Job interviewer")
    db_session.add(role)
    db_session.commit()
    db_session.refresh(role)

    user = User(
        role_id=role.id,
        full_name="Alice Recruiter",
        email="alice.recruiter@example.com",
        password_hash=hash_password("RecruiterPass123!"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    # 2. Login request with headers
    login_payload = {
        "email": "alice.recruiter@example.com",
        "password": "RecruiterPass123!"
    }
    headers = {
        "x-forwarded-for": "203.0.113.195",
        "user-agent": "TestBrowser/1.0"
    }
    response = client.post("/api/auth/login", json=login_payload, headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

    # Verify session in DB
    from src.models import Session as UserSession
    db_sess = db_session.query(UserSession).filter(UserSession.user_id == user.id).first()
    assert db_sess is not None
    assert db_sess.ip_address == "203.0.113.195"
    assert db_sess.user_agent == "TestBrowser/1.0"
    assert db_sess.token == data["access_token"]

    # 3. Verify JWT Payload
    token = data["access_token"]
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    assert payload["sub"] == str(user.id)
    assert payload["role"] == "Interviewer"
    assert "exp" in payload

def test_login_incorrect_password(client, db_session):
    role = Role(name="Interviewer", description="Job interviewer")
    db_session.add(role)
    db_session.commit()

    user = User(
        role_id=role.id,
        full_name="Alice Recruiter",
        email="alice.recruiter@example.com",
        password_hash=hash_password("RecruiterPass123!"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Login with wrong password
    login_payload = {
        "email": "alice.recruiter@example.com",
        "password": "WrongPass123!"
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"

def test_login_user_not_found(client, db_session):
    # Try to login with non-existent email
    login_payload = {
        "email": "ghost@example.com",
        "password": "SomePass123!"
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"

def test_get_me_success(client, db_session):
    # 1. Setup role and user
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user = User(
        role_id=role.id,
        full_name="John Candidate",
        email="john.candidate@example.com",
        password_hash=hash_password("CandidatePass123!"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    # 2. Authenticate
    login_payload = {
        "email": "john.candidate@example.com",
        "password": "CandidatePass123!"
    }
    login_response = client.post("/api/auth/login", json=login_payload)
    token = login_response.json()["access_token"]

    # 3. Call protected endpoint with bearer token
    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    
    data = response.json()
    assert data["email"] == "john.candidate@example.com"
    assert data["full_name"] == "John Candidate"
    assert data["id"] == user.id

def test_get_me_unauthorized_missing_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"

def test_get_me_unauthorized_invalid_token(client):
    headers = {"Authorization": "Bearer invalidtokenhere"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401
    assert response.json()["detail"] == "Could not validate credentials"

def test_register_success(client, db_session):
    # Ensure Candidate role exists
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Interviews candidate")
        db_session.add(role)
        db_session.commit()

    register_payload = {
        "full_name": "New Candidate",
        "email": "new.candidate@example.com",
        "password": "CandidatePass123!"
    }

    # 1. Register candidate
    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "New Candidate"
    assert data["email"] == "new.candidate@example.com"
    
    # 2. Login to verify password hash works
    login_payload = {
        "email": "new.candidate@example.com",
        "password": "CandidatePass123!"
    }
    login_response = client.post("/api/auth/login", json=login_payload)
    assert login_response.status_code == 200
    assert "access_token" in login_response.json()

def test_register_email_exists(client, db_session):
    # Ensure Candidate role exists
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Interviews candidate")
        db_session.add(role)
        db_session.commit()

    # Pre-register user
    user = User(
        role_id=role.id,
        full_name="Existing User",
        email="existing@example.com",
        password_hash=hash_password("PasswordPass123!"),
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    register_payload = {
        "full_name": "Another User",
        "email": "existing@example.com",
        "password": "NewPasswordPass123!"
    }
    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"


def test_register_interviewer_success(client, db_session):
    # Ensure Interviewer role exists
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviews recruiter")
        db_session.add(role)
        db_session.commit()

    register_payload = {
        "full_name": "New Interviewer",
        "email": "new.interviewer@example.com",
        "password": "InterviewerPass123!",
        "role": "Interviewer",
        "company_name": "IQISSMexico  Inc"
    }

    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == "New Interviewer"
    assert data["email"] == "new.interviewer@example.com"
    assert data["partner"] is not None
    assert data["partner"]["name"] == "IQISSMexico Inc"  # Spaces collapsed!

def test_register_interviewer_missing_company(client, db_session):
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviews recruiter")
        db_session.add(role)
        db_session.commit()

    register_payload = {
        "full_name": "New Interviewer",
        "email": "new.interviewer.fail@example.com",
        "password": "InterviewerPass123!",
        "role": "Interviewer",
        "company_name": "   "  # Empty company name
    }

    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "Company name is required for interviewer"

def test_register_interviewer_duplicate_company_normalization(client, db_session):
    # Setup Interviewer role
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviews recruiter")
        db_session.add(role)
        db_session.commit()

    # Pre-register a partner
    from src.models.partner import Partner
    existing_partner = Partner(name="IQISSMexico Inc")
    db_session.add(existing_partner)
    db_session.commit()

    register_payload = {
        "full_name": "New Recruiter",
        "email": "another.recruiter@example.com",
        "password": "InterviewerPass123!",
        "role": "Interviewer",
        "company_name": "ÍQÍSSMêxícó   Iñc"  # Same normalized name
    }

    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "Partner with this name already registered"

def test_register_invalid_role(client, db_session):
    register_payload = {
        "full_name": "Fake Admin",
        "email": "fake.admin@example.com",
        "password": "AdminPass123!",
        "role": "Admin"
    }
    response = client.post("/api/auth/register", json=register_payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "Only Candidate and Interviewer roles can register"


def test_register_weak_passwords(client, db_session):
    # Ensure Candidate role exists
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Interviews candidate")
        db_session.add(role)
        db_session.commit()

    weak_passwords = [
        "short",                # Too short
        "nouppercase123!",       # Missing uppercase
        "NOLOWERCASE123!",       # Missing lowercase
        "NoSpecialChar123",      # Missing special character
        "NoDigitsHere!"          # Missing digits
    ]

    for pwd in weak_passwords:
        register_payload = {
            "full_name": "Test User",
            "email": f"test.pwd.{weak_passwords.index(pwd)}@example.com",
            "password": pwd
        }
        response = client.post("/api/auth/register", json=register_payload)
        assert response.status_code == 422
        # Verify the error detail mentions the password field
        errors = response.json()["detail"]
        assert any("password" in err["loc"] for err in errors)



