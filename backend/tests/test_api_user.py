import uuid

from src.core.security import verify_password
from src.models import Interview, JobProfile, Role, User


def test_create_user_success(auth_client, db_session):
    # 1. Create a dependency role
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()
    db_session.refresh(role)

    # 2. POST to user creation API with plain text password
    user_data = {
        "role_id": role.id,
        "full_name": "Test User",
        "email": "test@example.com",
        "is_active": True,
        "password": "mysecretpassword"
    }
    response = auth_client.post("/api/user/", json=user_data)
    assert response.status_code == 201
    
    data = response.json()
    assert data["email"] == "test@example.com"
    assert data["full_name"] == "Test User"
    assert data["role_id"] == role.id
    assert data["is_active"] is True
    assert "id" in data
    assert "password" not in data  # Ensure plain password is not returned
    assert "password_hash" not in data  # Ensure hash is not exposed
    
    # 3. Verify in DB that it is correctly hashed
    db_user = db_session.query(User).filter_by(email="test@example.com").first()
    assert db_user is not None
    assert db_user.password_hash != "mysecretpassword"  # Plain text must not be stored
    assert verify_password("mysecretpassword", db_user.password_hash) is True

def test_create_user_email_exists(auth_client, db_session):
    # 1. Setup role and existing user
    role = Role(name="Interviewer", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()
    
    existing_user = User(role_id=role.id, full_name="Alice", email="alice@example.com")
    db_session.add(existing_user)
    db_session.commit()

    # 2. Try to create user with same email
    user_data = {
        "role_id": role.id,
        "full_name": "Alice Duplicate",
        "email": "alice@example.com",
        "password": "secure_password_123"
    }
    response = auth_client.post("/api/user/", json=user_data)
    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"

def test_create_user_role_not_found(auth_client):
    user_data = {
        "role_id": 999,  # Non-existent role
        "full_name": "John Doe",
        "email": "john@example.com",
        "password": "secure_password_123"
    }
    response = auth_client.post("/api/user/", json=user_data)
    assert response.status_code == 400
    assert response.json()["detail"] == "Role with id 999 not found"

def test_read_users(auth_client, db_session):
    # 1. Setup role and two users
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user1 = User(role_id=role.id, full_name="User One", email="one@example.com")
    user2 = User(role_id=role.id, full_name="User Two", email="two@example.com")
    db_session.add_all([user1, user2])
    db_session.commit()

    # 2. Get list of users
    response = auth_client.get("/api/user/")
    assert response.status_code == 200
    
    data = response.json()
    assert len(data) >= 2
    emails = [u["email"] for u in data]
    assert "one@example.com" in emails
    assert "two@example.com" in emails

def test_read_users_filter_roles(auth_client, db_session):
    # 1. Setup two roles and users
    role_admin = Role(name="FilterAdmin", description="Admin user")
    role_candidate = Role(name="FilterCandidate", description="Candidate user")
    db_session.add_all([role_admin, role_candidate])
    db_session.commit()

    user_admin = User(role_id=role_admin.id, full_name="Admin User", email="filter.admin@example.com")
    user_cand = User(role_id=role_candidate.id, full_name="Cand User", email="filter.cand@example.com")
    db_session.add_all([user_admin, user_cand])
    db_session.commit()

    # 2. Query only for role_admin
    response = auth_client.get(f"/api/user/?roles={role_admin.id}")
    assert response.status_code == 200
    data = response.json()
    emails = [u["email"] for u in data]
    assert "filter.admin@example.com" in emails
    assert "filter.cand@example.com" not in emails

    # 3. Query with invalid format
    response = auth_client.get("/api/user/?roles=invalid")
    assert response.status_code == 400

def test_read_user_by_id(auth_client, db_session):
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user = User(role_id=role.id, full_name="Alice Smith", email="alice.smith@example.com")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    response = auth_client.get(f"/api/user/{user.id}")
    assert response.status_code == 200
    assert response.json()["full_name"] == "Alice Smith"
    assert response.json()["email"] == "alice.smith@example.com"

def test_read_user_not_found(auth_client):
    response = auth_client.get("/api/user/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"

def test_update_user_success(auth_client, db_session):
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user = User(role_id=role.id, full_name="Original Name", email="orig@example.com")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    update_payload = {
        "full_name": "Updated Name",
        "email": "updated@example.com"
    }
    response = auth_client.put(f"/api/user/{user.id}", json=update_payload)
    assert response.status_code == 200
    
    data = response.json()
    assert data["full_name"] == "Updated Name"
    assert data["email"] == "updated@example.com"

    # Verify directly from DB session
    db_session.refresh(user)
    assert user.full_name == "Updated Name"
    assert user.email == "updated@example.com"

def test_update_user_password(auth_client, db_session):
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user = User(role_id=role.id, full_name="Original Name", email="orig@example.com", password_hash="old_hash")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    update_payload = {
        "password": "new_secure_password"
    }
    response = auth_client.put(f"/api/user/{user.id}", json=update_payload)
    assert response.status_code == 200

    # Verify directly from DB session that password was hashed
    db_session.refresh(user)
    assert user.password_hash != "new_secure_password"
    assert verify_password("new_secure_password", user.password_hash) is True

def test_update_user_email_exists(auth_client, db_session):
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user1 = User(role_id=role.id, full_name="User One", email="one@example.com")
    user2 = User(role_id=role.id, full_name="User Two", email="two@example.com")
    db_session.add_all([user1, user2])
    db_session.commit()
    db_session.refresh(user1)

    # Try updating user 1 to have email of user 2
    update_payload = {
        "email": "two@example.com"
    }
    response = auth_client.put(f"/api/user/{user1.id}", json=update_payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"

def test_update_user_role_not_found(auth_client, db_session):
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user = User(role_id=role.id, full_name="User One", email="one@example.com")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    response = auth_client.put(f"/api/user/{user.id}", json={"role_id": 999})
    assert response.status_code == 400
    assert response.json()["detail"] == "Role with id 999 not found"

def test_delete_user_success(auth_client, db_session):
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    user = User(role_id=role.id, full_name="To Delete", email="delete@example.com")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    response = auth_client.delete(f"/api/user/{user.id}")
    assert response.status_code == 200
    assert response.json()["full_name"] == "To Delete"

    # Verify deleted in DB
    deleted = db_session.query(User).filter_by(id=user.id).first()
    assert deleted is None

def test_delete_user_not_found(auth_client):
    response = auth_client.delete("/api/user/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"

def test_delete_user_referenced_restricted(auth_client, db_session):
    # Setup candidate, job, and an interview referencing them
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Alice Candidate", email="alice.candidate@example.com")
    db_session.add(candidate)
    db_session.commit()

    job = JobProfile(title="QA", system_prompt="Test prompt")
    db_session.add(job)
    db_session.commit()

    interview = Interview(
        uuid=uuid.uuid4(),
        candidate_id=candidate.id,
        job_profile_id=job.id,
        status="pending"
    )
    db_session.add(interview)
    db_session.commit()

    # Now attempt to delete candidate user (referenced by interview as Candidate_id with ON DELETE RESTRICT)
    response = auth_client.delete(f"/api/user/{candidate.id}")
    assert response.status_code == 400
    assert response.json()["detail"] == "Cannot delete user. It is referenced by other records."

def test_user_endpoints_unauthorized(client):
    # Verify that requesting user endpoints without authorization fails with 401
    response = client.get("/api/user/")
    assert response.status_code == 401
    
    response = client.post("/api/user/", json={})
    assert response.status_code == 401

    response = client.get("/api/user/roles")
    assert response.status_code == 401

def test_create_user_interviewer_requires_partner(auth_client, db_session):
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)

    user_data = {
        "role_id": role.id,
        "full_name": "Test Interviewer No Partner",
        "email": "interviewer_nopart@example.com",
        "is_active": True,
        "password": "mysecretpassword"
    }
    response = auth_client.post("/api/user/", json=user_data)
    assert response.status_code == 400
    assert "Partner is required" in response.json()["detail"]

def test_create_user_interviewer_success_with_partner(auth_client, db_session):
    from src.models import Partner
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)

    partner = Partner(name="Interviewer Partner Co", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    user_data = {
        "role_id": role.id,
        "partner_id": partner.id,
        "full_name": "Test Interviewer With Partner",
        "email": "interviewer_part@example.com",
        "is_active": True,
        "password": "mysecretpassword"
    }
    response = auth_client.post("/api/user/", json=user_data)
    assert response.status_code == 201
    data = response.json()
    assert data["partner_id"] == partner.id
    assert data["partner"]["name"] == "Interviewer Partner Co"

def test_update_user_interviewer_validation(auth_client, db_session):
    from src.models import Partner
    role_interviewer = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role_interviewer:
        role_interviewer = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role_interviewer)
        db_session.commit()
        db_session.refresh(role_interviewer)

    role_admin = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role_admin:
        role_admin = Role(name="Admin", description="Admin role")
        db_session.add(role_admin)
        db_session.commit()
        db_session.refresh(role_admin)

    partner = Partner(name="Update Test Partner", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    # Create admin first (no partner required)
    admin_user = User(
        role_id=role_admin.id,
        full_name="Admin To Be Interviewer",
        email="adm_to_int@example.com",
        password_hash="some_hash"
    )
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    # Attempt to update role to Interviewer without partner_id
    update_payload = {
        "role_id": role_interviewer.id
    }
    response = auth_client.put(f"/api/user/{admin_user.id}", json=update_payload)
    assert response.status_code == 400
    assert "Partner is required" in response.json()["detail"]

    # Update with valid partner_id
    update_payload = {
        "role_id": role_interviewer.id,
        "partner_id": partner.id
    }
    response = auth_client.put(f"/api/user/{admin_user.id}", json=update_payload)
    assert response.status_code == 200
    assert response.json()["partner_id"] == partner.id

def test_create_user_non_interviewer_clears_partner(auth_client, db_session):
    from src.models import Partner
    role = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role:
        role = Role(name="Admin", description="Admin role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)

    partner = Partner(name="Some Partner", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    user_data = {
        "role_id": role.id,
        "partner_id": partner.id,  # Set it, but should be ignored/cleared for Admin
        "full_name": "Admin With Attempted Partner",
        "email": "admin_attempt@example.com",
        "is_active": True,
        "password": "mysecretpassword"
    }
    response = auth_client.post("/api/user/", json=user_data)
    assert response.status_code == 201
    assert response.json()["partner_id"] is None

def test_user_requirements_candidate(client, db_session):
    from datetime import date

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import CandidateCV, Profile, Role, User
    
    # 1. Setup candidate role and user
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)
        
    candidate_user = User(
        role_id=role.id,
        full_name="Candidate User Test",
        email="cand_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    db_session.refresh(candidate_user)
    
    # Mock authentication for this candidate
    def mock_cand_user():
        return candidate_user
        
    app.dependency_overrides[get_current_user] = mock_cand_user
    
    try:
        # Check requirements (profile and CV should be missing)
        response = client.get("/api/user/requirements")
        assert response.status_code == 200
        data = response.json()
        keys = [r["key"] for r in data]
        assert "profile_incomplete" in keys
        assert "cv_missing" in keys
        
        # Add profile
        profile = Profile(
            user_id=candidate_user.id,
            birth_date=date(1995, 5, 15),
            preferred_language="en"
        )
        db_session.add(profile)
        db_session.commit()
        db_session.refresh(candidate_user)
        
        # Check requirements again (should only have cv_missing)
        response = client.get("/api/user/requirements")
        assert response.status_code == 200
        data = response.json()
        keys = [r["key"] for r in data]
        assert "profile_incomplete" not in keys
        assert "cv_missing" in keys
        
        # Add CV
        cv = CandidateCV(
            candidate_id=candidate_user.id,
            title="My CV",
            file_path="/path/to/cv.pdf"
        )
        db_session.add(cv)
        db_session.commit()
        db_session.refresh(candidate_user)
        
        # Check requirements again (should be completely empty)
        response = client.get("/api/user/requirements")
        assert response.status_code == 200
        assert len(response.json()) == 0
        
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_get_profile_not_found(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Profile Candidate Test",
        email="profile_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        response = client.get("/api/user/profile")
        assert response.status_code == 404
        assert response.json()["detail"] == "Profile not found"
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_create_or_update_profile_valid(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Profile Valid Test",
        email="profile_valid_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Create Profile
        payload = {
            "birth_date": "1990-01-01",
            "preferred_language": "en",
            "full_name": "New Full Name Created"
        }
        response = client.put("/api/user/profile", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["birth_date"] == "1990-01-01"
        assert data["preferred_language"] == "en"
        
        # Verify it exists in DB
        db_session.refresh(candidate_user)
        assert candidate_user.profile is not None
        assert candidate_user.profile.birth_date.strftime("%Y-%m-%d") == "1990-01-01"
        assert candidate_user.full_name == "New Full Name Created"
        
        # Update Profile
        payload = {
            "birth_date": "1995-12-31",
            "preferred_language": "es",
            "full_name": "  New Full Name Updated  "
        }
        response = client.put("/api/user/profile", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["birth_date"] == "1995-12-31"
        assert data["preferred_language"] == "es"
        
        db_session.refresh(candidate_user)
        assert candidate_user.full_name == "New Full Name Updated"
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_create_profile_invalid_language(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Profile Lang Test",
        email="profile_lang_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Pydantic field validation handles preferred_language
        payload = {
            "birth_date": "1990-01-01",
            "preferred_language": "fr" # French not supported
        }
        response = client.put("/api/user/profile", json=payload)
        assert response.status_code == 422
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_create_profile_future_birth_date(client, db_session):
    from datetime import date, timedelta

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Profile Future Test",
        email="profile_future_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        future_date = (date.today() + timedelta(days=1)).strftime("%Y-%m-%d")
        payload = {
            "birth_date": future_date,
            "preferred_language": "es"
        }
        response = client.put("/api/user/profile", json=payload)
        assert response.status_code == 422
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_upload_cv_valid(client, db_session):
    import io
    import os

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="CV Valid Test",
        email="cv_valid_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Create a mock PDF file
        file_content = b"%PDF-1.4 Mock PDF Content"
        files = {"file": ("my_cv.pdf", io.BytesIO(file_content), "application/pdf")}
        
        response = client.post("/api/user/cv", files=files, data={"title": "CV Valid Test"})
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["file_path"].startswith("/media/cvs/")
        assert data["file_path"].endswith(".pdf")
        
        # Verify it exists in DB
        db_session.refresh(candidate_user)
        assert len(candidate_user.cvs) == 1
        assert candidate_user.cvs[0].file_path == data["file_path"]
        
        # Verify physical file creation
        physical_path = data["file_path"].lstrip("/")
        assert os.path.exists(physical_path)
        
        # Clean up physical file
        if os.path.exists(physical_path):
            os.remove(physical_path)
            
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_upload_cv_invalid_type(client, db_session):
    import io

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="CV Invalid Test",
        email="cv_invalid_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Send text file instead of PDF
        files = {"file": ("test.txt", io.BytesIO(b"Hello world"), "text/plain")}
        response = client.post("/api/user/cv", files=files, data={"title": "CV Invalid Title"})
        assert response.status_code == 400
        assert "Only PDF files are allowed" in response.json()["detail"]
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_upload_cv_missing_title(client, db_session):
    import io

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="CV Missing Title Test",
        email="cv_missing_title_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        file_content = b"%PDF-1.4 Mock PDF Content"
        files = {"file": ("my_cv.pdf", io.BytesIO(file_content), "application/pdf")}
        
        # Test 1: missing title parameter entirely
        response = client.post("/api/user/cv", files=files)
        assert response.status_code == 422 # FastAPI validation error for missing field
        
        # Test 2: empty title parameter
        response = client.post("/api/user/cv", files=files, data={"title": "   "})
        assert response.status_code == 400
        assert "CV title is required and cannot be empty" in response.json()["detail"]
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_get_user_requirements_with_resolution_path(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Requirements Path Test",
        email="req_path_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        response = client.get("/api/user/requirements")
        assert response.status_code == 200
        data = response.json()
        for req in data:
            assert req["resolution_path"] == "/candidate/wizard"
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_delete_cv_success(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import CandidateCV, Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="CV Delete Test",
        email="cv_del_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    cv = CandidateCV(
        candidate_id=candidate_user.id,
        title="My Delete CV",
        file_path="/media/cvs/test_delete.pdf"
    )
    db_session.add(cv)
    db_session.commit()
    db_session.refresh(cv)
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        response = client.delete(f"/api/user/cv/{cv.id}")
        assert response.status_code == 204
        
        # Verify from DB
        db_session.refresh(candidate_user)
        assert len(candidate_user.cvs) == 0
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_upload_cv_max_limit(client, db_session):
    import io

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import CandidateCV, Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="CV Max Test",
        email="cv_max_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    # Pre-upload 2 CVs
    cv1 = CandidateCV(candidate_id=candidate_user.id, title="CV 1", file_path="/media/cvs/cv1.pdf")
    cv2 = CandidateCV(candidate_id=candidate_user.id, title="CV 2", file_path="/media/cvs/cv2.pdf")
    db_session.add_all([cv1, cv2])
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Try uploading a third CV
        files = {"file": ("cv3.pdf", io.BytesIO(b"%PDF-1.4 Mock CV"), "application/pdf")}
        response = client.post("/api/user/cv", files=files, data={"title": "CV 3"})
        assert response.status_code == 400
        assert "Maximum number of CVs" in response.json()["detail"]
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_change_password_success(client, db_session):
    from src.api.deps import get_current_user
    from src.core.security import hash_password, verify_password
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Password Test",
        email="pass_test@example.com",
        password_hash=hash_password("oldpassword"),
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        payload = {
            "current_password": "oldpassword",
            "new_password": "newsecurepassword"
        }
        response = client.put("/api/user/password", json=payload)
        assert response.status_code == 200
        
        # Verify in DB
        db_session.refresh(candidate_user)
        assert verify_password("newsecurepassword", candidate_user.password_hash) is True
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_change_password_invalid(client, db_session):
    from src.api.deps import get_current_user
    from src.core.security import hash_password
    from src.main import app
    from src.models import Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="Password Fail Test",
        email="pass_fail_test@example.com",
        password_hash=hash_password("oldpassword"),
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Invalid current password
        payload = {
            "current_password": "wrongpassword",
            "new_password": "newsecurepassword"
        }
        response = client.put("/api/user/password", json=payload)
        assert response.status_code == 400
        assert "Incorrect current password" in response.json()["detail"]
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_upload_cv_background_processing(client, db_session, monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    import io
    import os
    from unittest.mock import MagicMock, patch

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import CandidateCV, Role, User
    
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
        
    candidate_user = User(
        role_id=role.id,
        full_name="CV Background Test",
        email="cv_bg_test@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: candidate_user
    try:
        # Mock Gemini API response
        mock_response = MagicMock()
        mock_response.text = "Mocked English summary: Experienced software architect and engineer profile."
        
        # We patch SessionLocal inside src.db.session to return the test db_session
        # and prevent closing it during the task
        with patch.object(db_session, "close", lambda: None):
            with patch("src.services.llm.SessionLocal", return_value=db_session):
                # We patch google.genai.Client directly
                with patch("google.genai.Client") as mock_client_cls:
                    mock_client = MagicMock()
                    mock_client.models.generate_content.return_value = mock_response
                    mock_client_cls.return_value = mock_client
                    
                    # Send a mock PDF file
                    file_content = b"%PDF-1.4 Mock PDF Content"
                    files = {"file": ("my_cv.pdf", io.BytesIO(file_content), "application/pdf")}
                    
                    # Note: TestClient runs background tasks synchronously by default
                    response = client.post("/api/user/cv", files=files, data={"title": "CV Background Title"})
                    assert response.status_code == 200
                    
                    data = response.json()
                    assert "id" in data
                    assert data["file_path"].startswith("/media/cvs/")
                    assert data["summary"] == "Processing CV summary..."  # Response should have initial placeholder
            
            # Verify that the background task completed and updated the DB
            # Fetch directly from DB
            db_session.expire_all()
            cv = db_session.query(CandidateCV).filter(CandidateCV.id == data["id"]).first()
            assert cv is not None
            assert cv.summary == "Mocked English summary: Experienced software architect and engineer profile."
            
            # Clean up local mock file
            physical_path = cv.file_path.lstrip("/")
            if os.path.exists(physical_path):
                os.remove(physical_path)
                
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_user_endpoints_forbidden_for_candidates(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User

    # Create candidate role and user
    role_cand = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role_cand:
        role_cand = Role(name="Candidate", description="Candidate role")
        db_session.add(role_cand)
        db_session.commit()
    cand_user = User(role_id=role_cand.id, full_name="Cand User", email="cand@example.com", is_active=True)
    db_session.add(cand_user)
    db_session.commit()

    db_session.refresh(cand_user, ["role"])

    app.dependency_overrides[get_current_user] = lambda: cand_user

    # 1. Create User -> 403
    response = client.post("/api/user/", json={
        "role_id": role_cand.id,
        "full_name": "New User",
        "email": "newuser@example.com",
        "password": "password"
    })
    assert response.status_code == 403

    # 2. List Users -> 403
    response = client.get("/api/user/")
    assert response.status_code == 403

    # 3. Read Roles -> 403
    response = client.get("/api/user/roles")
    assert response.status_code == 403

    # 4. Read User by ID -> 403
    response = client.get("/api/user/1")
    assert response.status_code == 403

    # 5. Update User -> 403
    response = client.put("/api/user/1", json={"full_name": "Updated"})
    assert response.status_code == 403

    # 6. Delete User -> 403
    response = client.delete("/api/user/1")
    assert response.status_code == 403

    del app.dependency_overrides[get_current_user]


def test_interviewer_access_to_candidates(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User

    # Roles setup
    role_cand = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role_cand:
        role_cand = Role(name="Candidate", description="Candidate role")
        db_session.add(role_cand)
        db_session.commit()
    role_int = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role_int:
        role_int = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role_int)
        db_session.commit()
    role_admin = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role_admin:
        role_admin = Role(name="Admin", description="Admin role")
        db_session.add(role_admin)
        db_session.commit()

    # Partner setup
    from src.models import Partner
    partner = Partner(name="Test Partner", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    # Users setup
    interviewer = User(role_id=role_int.id, partner_id=partner.id, full_name="Interviewer User", email="interviewer@example.com", is_active=True)
    candidate = User(role_id=role_cand.id, full_name="Candidate User", email="candidate@example.com", is_active=True)
    admin = User(role_id=role_admin.id, full_name="Admin User", email="admin@example.com", is_active=True)
    db_session.add_all([interviewer, candidate, admin])
    db_session.commit()

    db_session.refresh(interviewer, ["role"])
    db_session.refresh(candidate, ["role"])
    db_session.refresh(admin, ["role"])

    app.dependency_overrides[get_current_user] = lambda: interviewer

    try:
        # 1. Listing without filter -> 403
        response = client.get("/api/user/")
        assert response.status_code == 403

        # 2. Listing filtering by Interviewer role -> 403
        response = client.get(f"/api/user/?roles={role_int.id}")
        assert response.status_code == 403

        # 3. Listing filtering by Candidate role -> 200 (Success)
        response = client.get(f"/api/user/?roles={role_cand.id}")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 1
        emails = [u["email"] for u in data]
        assert "candidate@example.com" in emails
        assert "admin@example.com" not in emails

        # 4. GET Candidate by ID -> 200 (Success)
        response = client.get(f"/api/user/{candidate.id}")
        assert response.status_code == 200

        # 5. GET Admin by ID -> 403
        response = client.get(f"/api/user/{admin.id}")
        assert response.status_code == 403

        # 6. PUT Candidate -> 200 (Success)
        response = client.put(f"/api/user/{candidate.id}", json={"full_name": "Updated Cand"})
        assert response.status_code == 200

        # 7. PUT Admin -> 403
        response = client.put(f"/api/user/{admin.id}", json={"full_name": "Updated Admin"})
        assert response.status_code == 403

        # 8. DELETE Admin -> 403
        response = client.delete(f"/api/user/{admin.id}")
        assert response.status_code == 403

        # 9. DELETE Candidate -> 200 (Success)
        response = client.delete(f"/api/user/{candidate.id}")
        assert response.status_code == 200

    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_generate_telegram_code_success(client, db_session):
    from unittest.mock import AsyncMock, MagicMock, patch

    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User

    role = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role:
        role = Role(name="Admin", description="Admin role")
        db_session.add(role)
        db_session.commit()

    admin_user = User(
        role_id=role.id,
        full_name="Telegram Code Admin",
        email="telegram_admin@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(admin_user)
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: admin_user

    mock_client = AsyncMock()
    mock_client.get.return_value = None
    mock_client.exists.return_value = False
    mock_client.set.return_value = True

    mock_redis = MagicMock()
    mock_redis.__aenter__.return_value = mock_client
    mock_redis.__aexit__.return_value = AsyncMock()

    try:
        with patch("src.api.v1.endpoints.user.get_redis_client", return_value=mock_redis):
            response = client.post("/api/user/telegram-code")
            assert response.status_code == 200
            data = response.json()
            assert "code" in data
            assert len(data["code"]) == 5
            assert "expires_in" in data
            assert data["expires_in"] == 900
            
            # Verify Redis calls
            mock_client.set.assert_called()
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_generate_telegram_code_forbidden_for_candidates(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User

    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()

    candidate_user = User(
        role_id=role.id,
        full_name="Telegram Code Candidate",
        email="telegram_cand@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(candidate_user)
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: candidate_user

    try:
        response = client.post("/api/user/telegram-code")
        assert response.status_code == 403
        assert "Only administrative accounts can link Telegram channels" in response.json()["detail"]
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_generate_telegram_code_already_linked(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    from src.models.user_identity import UserIdentity

    role = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role:
        role = Role(name="Admin", description="Admin role")
        db_session.add(role)
        db_session.commit()

    admin_user = User(
        role_id=role.id,
        full_name="Telegram Linked Admin",
        email="telegram_linked@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    # Add active Telegram identity link
    identity = UserIdentity(
        user_id=admin_user.id,
        provider="telegram",
        provider_user_id="12345678"
    )
    db_session.add(identity)
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: admin_user

    try:
        response = client.post("/api/user/telegram-code")
        assert response.status_code == 400
        assert "active Telegram account linked" in response.json()["detail"]
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]


def test_unlink_telegram_success(client, db_session):
    from src.api.deps import get_current_user
    from src.main import app
    from src.models import Role, User
    from src.models.user_identity import UserIdentity

    role = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role:
        role = Role(name="Admin", description="Admin role")
        db_session.add(role)
        db_session.commit()

    admin_user = User(
        role_id=role.id,
        full_name="Telegram Unlink Admin",
        email="telegram_unlink@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    # Add Telegram identity link
    identity = UserIdentity(
        user_id=admin_user.id,
        provider="telegram",
        provider_user_id="99988877"
    )
    db_session.add(identity)
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: admin_user

    try:
        # Verify identity exists in DB
        db_identity = db_session.query(UserIdentity).filter(
            UserIdentity.user_id == admin_user.id,
            UserIdentity.provider == "telegram"
        ).first()
        assert db_identity is not None

        response = client.delete("/api/user/unlink/telegram")
        assert response.status_code == 200
        assert response.json() == {"success": True}

        # Verify identity was removed
        db_session.expire_all()
        db_identity_after = db_session.query(UserIdentity).filter(
            UserIdentity.user_id == admin_user.id,
            UserIdentity.provider == "telegram"
        ).first()
        assert db_identity_after is None
    finally:
        if get_current_user in app.dependency_overrides:
            del app.dependency_overrides[get_current_user]






