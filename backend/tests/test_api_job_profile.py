import pytest
import uuid
from src.models import Role, User, JobProfile, Interview, Partner

def test_create_job_profile_success(auth_client, db_session):
    # 1. Setup a partner and a user to act as creator
    partner = Partner(name="Test Partner Inc.", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    role = Role(name="Interviewer", description="Interviewer user")
    db_session.add(role)
    db_session.commit()
    
    user = User(role_id=role.id, full_name="Interviewer One", email="interviewer.one@example.com")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    # 2. POST to job profiles creation API
    payload = {
        "title": "Python Backend Developer",
        "description": "FastAPI expert",
        "short_description": "Intro backend developer description",
        "max_messages": 15,
        "system_prompt": "Conduct a technical interview focusing on Python core, FastAPI, and SQLAlchemy.",
        "is_active": True,
        "created_by": user.id,
        "partner_id": partner.id
    }
    response = auth_client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 201
    
    data = response.json()
    assert data["title"] == "Python Backend Developer"
    assert data["description"] == "FastAPI expert"
    assert data["short_description"] == "Intro backend developer description"
    assert data["max_messages"] == 15
    assert data["system_prompt"] == "Conduct a technical interview focusing on Python core, FastAPI, and SQLAlchemy."
    assert data["is_active"] is True
    assert data["created_by"] == user.id
    assert data["partner_id"] == partner.id
    assert "id" in data

def test_create_job_profile_without_creator(auth_client, db_session):
    partner = Partner(name="Test Partner Inc. 2", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    payload = {
        "title": "Frontend Developer",
        "description": "React expert",
        "system_prompt": "Conduct a technical interview focusing on React and modern CSS.",
        "is_active": True,
        "created_by": None,
        "partner_id": partner.id
    }
    response = auth_client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 201
    
    data = response.json()
    assert data["title"] == "Frontend Developer"
    assert data["created_by"] is None
    assert data["partner_id"] == partner.id

def test_create_job_profile_creator_not_found(auth_client, db_session):
    partner = Partner(name="Test Partner Inc. 3", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    payload = {
        "title": "Data Engineer",
        "description": "Spark expert",
        "system_prompt": "Conduct a technical interview focusing on Spark and ETL pipelines.",
        "is_active": True,
        "created_by": 9999,  # Non-existent user ID
        "partner_id": partner.id
    }
    response = auth_client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "User with id 9999 not found"

def test_read_job_profiles(auth_client, db_session):
    # Setup job profiles
    job1 = JobProfile(title="React Developer", system_prompt="React expert", is_active=True)
    job2 = JobProfile(title="Node Developer", system_prompt="Node expert", is_active=False)
    db_session.add_all([job1, job2])
    db_session.commit()

    # Get all (should only return active by default)
    response = auth_client.get("/api/job-profiles/")
    assert response.status_code == 200
    data = response.json()
    items = data["items"]
    titles = [job["title"] for job in items]
    assert "React Developer" in titles
    assert "Node Developer" not in titles

    # Get all with include_inactive=true
    response_all = auth_client.get("/api/job-profiles/?include_inactive=true")
    assert response_all.status_code == 200
    data_all = response_all.json()
    items_all = data_all["items"]
    assert len(items_all) >= 2
    titles_all = [job["title"] for job in items_all]
    assert "React Developer" in titles_all
    assert "Node Developer" in titles_all

    # Filter active
    response_active = auth_client.get("/api/job-profiles/?is_active=true")
    assert response_active.status_code == 200
    data_active = response_active.json()
    items_active = data_active["items"]
    titles_active = [job["title"] for job in items_active]
    assert "React Developer" in titles_active
    assert "Node Developer" not in titles_active

    # Filter inactive
    response_inactive = auth_client.get("/api/job-profiles/?is_active=false")
    assert response_inactive.status_code == 200
    data_inactive = response_inactive.json()
    items_inactive = data_inactive["items"]
    titles_inactive = [job["title"] for job in items_inactive]
    assert "React Developer" not in titles_inactive
    assert "Node Developer" in titles_inactive

def test_read_job_profile_by_id(auth_client, db_session):
    job = JobProfile(title="Ruby Developer", system_prompt="Ruby expert", is_active=True)
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)

    response = auth_client.get(f"/api/job-profiles/{job.id}")
    assert response.status_code == 200
    assert response.json()["title"] == "Ruby Developer"

def test_read_job_profile_not_found(auth_client):
    response = auth_client.get("/api/job-profiles/9999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Job Profile not found"

def test_update_job_profile_success(auth_client, db_session):
    role = Role(name="Interviewer", description="Interviewer user")
    db_session.add(role)
    db_session.commit()
    
    user1 = User(role_id=role.id, full_name="Interviewer 1", email="i1@example.com")
    user2 = User(role_id=role.id, full_name="Interviewer 2", email="i2@example.com")
    db_session.add_all([user1, user2])
    db_session.commit()
    
    job = JobProfile(title="Original Title", system_prompt="Orig prompt", created_by=user1.id)
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)

    # Update title, creator, short description and max messages
    payload = {
        "title": "New Title",
        "short_description": "Updated short intro",
        "max_messages": 8,
        "created_by": user2.id
    }
    response = auth_client.put(f"/api/job-profiles/{job.id}", json=payload)
    assert response.status_code == 200
    
    data = response.json()
    assert data["title"] == "New Title"
    assert data["short_description"] == "Updated short intro"
    assert data["max_messages"] == 8
    assert data["created_by"] == user2.id

    # Verify in DB
    db_session.refresh(job)
    assert job.title == "New Title"
    assert job.short_description == "Updated short intro"
    assert job.max_messages == 8
    assert job.created_by == user2.id

def test_update_job_profile_creator_not_found(auth_client, db_session):
    job = JobProfile(title="Original Title", system_prompt="Orig prompt")
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)

    payload = {
        "created_by": 9999
    }
    response = auth_client.put(f"/api/job-profiles/{job.id}", json=payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "User with id 9999 not found"

def test_delete_job_profile_hard_delete_success(auth_client, db_session):
    job = JobProfile(title="DevOps Engineer", system_prompt="Devops expert", is_active=True)
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)

    response = auth_client.delete(f"/api/job-profiles/{job.id}")
    assert response.status_code == 200

    # Verify it is physically deleted from the database
    db_job = db_session.query(JobProfile).filter(JobProfile.id == job.id).first()
    assert db_job is None

    # Verify endpoint returns 404 when trying to read it
    read_resp = auth_client.get(f"/api/job-profiles/{job.id}")
    assert read_resp.status_code == 404

def test_deactivate_job_profile_referenced_by_interview(auth_client, db_session):
    # Setup candidate, job, and interview
    role = Role(name="Candidate", description="Candidate user")
    db_session.add(role)
    db_session.commit()
    
    candidate = User(role_id=role.id, full_name="Bob Candidate", email="bob@example.com")
    db_session.add(candidate)
    db_session.commit()
    
    job = JobProfile(title="QA Engineer", system_prompt="QA expert", is_active=True)
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)
    
    interview = Interview(
        uuid=uuid.uuid4(),
        candidate_id=candidate.id,
        job_profile_id=job.id,
        status="pending"
    )
    db_session.add(interview)
    db_session.commit()

    # Now deactivating should work perfectly (no SQL IntegrityError restriction on delete since we just update is_active)
    response = auth_client.delete(f"/api/job-profiles/{job.id}")
    assert response.status_code == 200
    assert response.json()["is_active"] is False

    # Verify in DB
    db_session.refresh(job)
    assert job.is_active is False

def test_deactivate_job_profile_not_found(auth_client):
    response = auth_client.delete("/api/job-profiles/9999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Job Profile not found"

def test_read_public_job_profiles(client, db_session):
    # Setup job profiles: one active, one inactive
    job1 = JobProfile(title="Public React Developer", description="Full React desc", short_description="Intro React", system_prompt="React expert", is_active=True)
    job2 = JobProfile(title="Public Node Developer", description="Full Node desc", short_description="Intro Node", system_prompt="Node expert", is_active=False)
    db_session.add_all([job1, job2])
    db_session.commit()

    response = client.get("/api/job-profiles/public/")
    assert response.status_code == 200
    data = response.json()
    items = data["items"]
    
    # Assert only the active one is returned
    titles = [job["title"] for job in items]
    assert "Public React Developer" in titles
    assert "Public Node Developer" not in titles

    # Assert that sensitive fields are NOT in the response, but description IS
    for job in items:
        assert "system_prompt" not in job
        assert "created_by" not in job
        assert "description" in job
        assert job["description"] == "Full React desc"
        assert "short_description" in job
        assert "created_at" in job

def test_read_public_job_profile_by_uuid(client, db_session):
    # Setup active and inactive profiles
    job_active = JobProfile(title="Active Public Developer", description="Full description active", short_description="Intro active", system_prompt="Confidential prompt active", is_active=True)
    job_inactive = JobProfile(title="Inactive Public Developer", description="Full description inactive", short_description="Intro inactive", system_prompt="Confidential prompt inactive", is_active=False)
    db_session.add_all([job_active, job_inactive])
    db_session.commit()
    db_session.refresh(job_active)
    db_session.refresh(job_inactive)

    # Test active profile retrieval
    response = client.get(f"/api/job-profiles/public/{job_active.uuid}")
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Active Public Developer"
    assert data["description"] == "Full description active"
    assert data["short_description"] == "Intro active"
    assert "system_prompt" not in data
    assert "created_by" not in data

    # Test inactive profile retrieval (should return 404)
    response_inactive = client.get(f"/api/job-profiles/public/{job_inactive.uuid}")
    assert response_inactive.status_code == 404

def test_read_job_profiles_search(auth_client, db_session):
    partner = Partner(name="Microsoft Corporation", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    job1 = JobProfile(title="React Developer", description="Build UI elements", system_prompt="React expert", is_active=True, partner_id=partner.id)
    job2 = JobProfile(title="Node Developer", description="Backend services", system_prompt="Node expert", is_active=True)
    db_session.add_all([job1, job2])
    db_session.commit()

    # Search for "React" -> should return job1
    response = auth_client.get("/api/job-profiles/?q=React")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["title"] == "React Developer"

    # Search for "Backend" -> should return job2
    response = auth_client.get("/api/job-profiles/?q=Backend")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["title"] == "Node Developer"

    # Search for "Microsoft" -> should return job1 (matching partner name!)
    response = auth_client.get("/api/job-profiles/?q=Microsoft")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["title"] == "React Developer"

    # Search for non-existent -> should return 0
    response = auth_client.get("/api/job-profiles/?q=Nonexistent")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 0

def test_job_profile_endpoints_unauthorized(client):
    # Verify that requesting job-profile CRUD endpoints without authorization fails with 401
    response = client.get("/api/job-profiles/")
    assert response.status_code == 401
    
    response = client.post("/api/job-profiles/", json={})
    assert response.status_code == 401

    response = client.put("/api/job-profiles/1", json={})
    assert response.status_code == 401

    response = client.delete("/api/job-profiles/1")
    assert response.status_code == 401


def test_job_profile_candidate_forbidden(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user

    # Setup Partner
    partner = Partner(name="Candidate Co")
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    # Setup Candidate user
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
    user = User(role_id=role.id, full_name="Candidate User", email="candidate.user@example.com", is_active=True)
    db_session.add(user)
    db_session.commit()

    # Override current user dependency
    app.dependency_overrides[get_current_user] = lambda: user

    # 1. List
    response = client.get("/api/job-profiles/")
    assert response.status_code == 403
    assert response.json()["detail"] == "Candidates do not have access to this resource"

    # 2. Detail
    response = client.get("/api/job-profiles/1")
    assert response.status_code == 403

    # 3. Create
    payload = {
        "title": "Test Title",
        "description": "Test description",
        "system_prompt": "Test system prompt",
        "partner_id": partner.id
    }
    response = client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 403

    # 4. Update
    response = client.put("/api/job-profiles/1", json={"title": "Test"})
    assert response.status_code == 403

    # 5. Delete
    response = client.delete("/api/job-profiles/1")
    assert response.status_code == 403

    # Clear override
    del app.dependency_overrides[get_current_user]

def test_job_profile_interviewer_partner_restriction(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user

    # Setup Partner A & Partner B
    partner_a = Partner(name="Company A")
    partner_b = Partner(name="Company B")
    db_session.add_all([partner_a, partner_b])
    db_session.commit()

    # Setup Interviewer user from Partner A
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role)
        db_session.commit()
    user = User(
        role_id=role.id,
        partner_id=partner_a.id,
        full_name="Interviewer Company A",
        email="interviewer.a@example.com",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Setup job profiles
    job_a = JobProfile(title="Job Company A", system_prompt="Prompt", partner_id=partner_a.id, is_active=True)
    job_b = JobProfile(title="Job Company B", system_prompt="Prompt", partner_id=partner_b.id, is_active=True)
    db_session.add_all([job_a, job_b])
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: user

    # 1. Listing should only return job_a
    response = client.get("/api/job-profiles/")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["id"] == job_a.id

    # 2. Detail of job_a -> Success (200)
    response = client.get(f"/api/job-profiles/{job_a.id}")
    assert response.status_code == 200

    # 3. Detail of job_b -> Forbidden (403)
    response = client.get(f"/api/job-profiles/{job_b.id}")
    assert response.status_code == 403

    # 4. Create job profile for partner_b -> Forbidden (403)
    payload = {
        "title": "New Job B",
        "description": "Desc",
        "system_prompt": "Prompt",
        "is_active": True,
        "partner_id": partner_b.id
    }
    response = client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 403

    # 5. Create job profile for partner_a -> Success (201)
    payload["partner_id"] = partner_a.id
    response = client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 201

    # 6. Update job_b -> Forbidden (403)
    response = client.put(f"/api/job-profiles/{job_b.id}", json={"title": "Updated"})
    assert response.status_code == 403

    # 7. Update job_a to partner_b -> Forbidden (403)
    response = client.put(f"/api/job-profiles/{job_a.id}", json={"partner_id": partner_b.id})
    assert response.status_code == 403

    # 8. Delete job_b -> Forbidden (403)
    response = client.delete(f"/api/job-profiles/{job_b.id}")
    assert response.status_code == 403

    # 9. Delete job_a -> Success (200)
    response = client.delete(f"/api/job-profiles/{job_a.id}")
    assert response.status_code == 200

    del app.dependency_overrides[get_current_user]


def test_create_job_profile_admin_missing_partner(auth_client, db_session):
    payload = {
        "title": "Python Backend Developer",
        "description": "FastAPI expert",
        "short_description": "Intro backend developer description",
        "max_messages": 15,
        "system_prompt": "Conduct a technical interview focusing on Python core, FastAPI, and SQLAlchemy.",
        "is_active": True,
    }
    response = auth_client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 400
    assert response.json()["detail"] == "partner_id is required for Admin role"


def test_create_job_profile_interviewer_success(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user

    # Setup Partner
    partner = Partner(name="Interviewer Company", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    # Setup Interviewer user
    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role)
        db_session.commit()
    user = User(
        role_id=role.id,
        partner_id=partner.id,
        full_name="Interviewer User",
        email="interviewer.user.test@example.com",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    app.dependency_overrides[get_current_user] = lambda: user

    payload = {
        "title": "React Developer",
        "description": "Frontend expert",
        "short_description": "React vacancy",
        "max_messages": 10,
        "system_prompt": "Conduct React interview.",
        "is_active": True,
    }
    response = client.post("/api/job-profiles/", json=payload)
    assert response.status_code == 201
    
    data = response.json()
    assert data["title"] == "React Developer"
    assert data["partner_id"] == partner.id

    del app.dependency_overrides[get_current_user]


def test_read_job_profile_by_uuid_success(auth_client, db_session):
    partner = Partner(name="Microsoft Corporation", is_active=True)
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)

    job = JobProfile(
        title="Ruby Developer",
        system_prompt="Ruby expert",
        is_active=True,
        partner_id=partner.id
    )
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)

    response = auth_client.get(f"/api/job-profiles/by-uuid/{job.uuid}")
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Ruby Developer"
    assert data["system_prompt"] == "Ruby expert"
    assert data["partner_id"] == partner.id


def test_read_job_profile_by_uuid_forbidden_partner(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user

    partner_a = Partner(name="Company A")
    partner_b = Partner(name="Company B")
    db_session.add_all([partner_a, partner_b])
    db_session.commit()

    role = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role)
        db_session.commit()
    user = User(
        role_id=role.id,
        partner_id=partner_a.id,
        full_name="Interviewer Company A",
        email="interviewer.a@example.com",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    job_b = JobProfile(
        title="Job Company B",
        system_prompt="Prompt",
        partner_id=partner_b.id,
        is_active=True
    )
    db_session.add(job_b)
    db_session.commit()
    db_session.refresh(job_b)

    app.dependency_overrides[get_current_user] = lambda: user

    response = client.get(f"/api/job-profiles/by-uuid/{job_b.uuid}")
    assert response.status_code == 403

    del app.dependency_overrides[get_current_user]

