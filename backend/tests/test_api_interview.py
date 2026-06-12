import pytest
import uuid
from src.models import Role, User, JobProfile, Interview, InterviewMessage
from src.schemas.enums import InterviewStatus, MessageRole

def test_create_interview_success(auth_client, db_session):
    # 1. Setup role and candidate
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Candidate Bob", email="bob@example.com")
    db_session.add(candidate)
    db_session.commit()

    # 2. Setup job profile
    job_profile = JobProfile(title="FastAPI vacancy", system_prompt="Answer technical questions.")
    db_session.add(job_profile)
    db_session.commit()

    # 3. Request creation of an interview
    interview_data = {
        "candidate_id": candidate.id,
        "job_profile_id": job_profile.id,
        "scheduled_at": "2026-06-01T15:00:00"
    }
    response = auth_client.post("/api/interviews/", json=interview_data)
    assert response.status_code == 201

    data = response.json()
    assert data["candidate_id"] == candidate.id
    assert data["job_profile_id"] == job_profile.id
    assert data["status"] == "pending"
    assert "uuid" in data
    assert "id" in data

def test_create_interview_duplicate_registration(auth_client, db_session):
    # Ensure Candidate role exists
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Interviews candidate")
        db_session.add(role)
        db_session.commit()

    candidate = User(role_id=role.id, full_name="Candidate Double", email="double@example.com")
    db_session.add(candidate)
    db_session.commit()

    job_profile = JobProfile(title="Duplicate vacancy", system_prompt="Answer technical questions.")
    db_session.add(job_profile)
    db_session.commit()

    interview_data = {
        "candidate_id": candidate.id,
        "job_profile_id": job_profile.id,
    }
    # First creation should succeed
    response1 = auth_client.post("/api/interviews/", json=interview_data)
    assert response1.status_code == 201

    # Second creation (duplicate) should fail with 400
    response2 = auth_client.post("/api/interviews/", json=interview_data)
    assert response2.status_code == 400
    assert "Candidate is already registered for this job profile" in response2.json()["detail"]

def test_create_interview_candidate_not_found(auth_client, db_session):
    # 1. Setup job profile
    job_profile = JobProfile(title="FastAPI vacancy", system_prompt="Answer technical questions.")
    db_session.add(job_profile)
    db_session.commit()

    # 2. Try creating interview with non-existent candidate id
    interview_data = {
        "candidate_id": 999,
        "job_profile_id": job_profile.id
    }
    response = auth_client.post("/api/interviews/", json=interview_data)
    assert response.status_code == 400
    assert "Candidate with id 999 not found" in response.json()["detail"]

def test_create_interview_job_profile_not_found(auth_client, db_session):
    # 1. Setup role and candidate
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Bob", email="bob.j@example.com")
    db_session.add(candidate)
    db_session.commit()

    # 2. Try creating interview with non-existent job profile id
    interview_data = {
        "candidate_id": candidate.id,
        "job_profile_id": 999
    }
    response = auth_client.post("/api/interviews/", json=interview_data)
    assert response.status_code == 400
    assert "Job Profile with id 999 not found" in response.json()["detail"]

def test_read_interviews(auth_client, db_session):
    # 1. Setup entities
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Charlie", email="charlie@example.com")
    job = JobProfile(title="React vacancy", system_prompt="Frontend prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    interview1 = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.PENDING.value)
    interview2 = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.ACTIVE.value)
    db_session.add_all([interview1, interview2])
    db_session.commit()

    # 2. GET list
    response = auth_client.get("/api/interviews/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2

def test_read_interview_by_id(auth_client, db_session):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Diana", email="diana@example.com")
    job = JobProfile(title="Python vacancy", system_prompt="Backend prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    interview = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)

    response = auth_client.get(f"/api/interviews/{interview.id}")
    assert response.status_code == 200
    assert response.json()["candidate_id"] == candidate.id
    assert response.json()["status"] == "pending"

def test_read_interview_not_found(auth_client):
    response = auth_client.get("/api/interviews/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Interview not found"

def test_update_interview(auth_client, db_session):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Edward", email="edward@example.com")
    job = JobProfile(title="Vacancy", system_prompt="Prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    interview = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)

    # Update status to active
    payload = {
        "status": "active"
    }
    response = auth_client.put(f"/api/interviews/{interview.id}", json=payload)
    assert response.status_code == 200
    assert response.json()["status"] == "active"

    # Verify directly in DB
    db_session.refresh(interview)
    assert interview.status == "active"

def test_delete_interview(auth_client, db_session):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Fiona", email="fiona@example.com")
    job = JobProfile(title="Vacancy", system_prompt="Prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    interview = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)

    response = auth_client.delete(f"/api/interviews/{interview.id}")
    assert response.status_code == 200

    # Verify deleted
    deleted = db_session.query(Interview).filter_by(id=interview.id).first()
    assert deleted is None

def test_read_interviews_filter(auth_client, db_session):
    # Setup candidate & job
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Filter Test User", email="filter@example.com")
    job = JobProfile(title="Filter Test Vacancy", system_prompt="Prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    # Create active and inactive interviews
    int_active = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.ACTIVE.value)
    int_pending = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.PENDING.value)
    db_session.add_all([int_active, int_pending])
    db_session.commit()

    # Query active interviews only
    response = auth_client.get("/api/interviews/?status=active")
    assert response.status_code == 200
    data = response.json()
    items = data["items"]
    
    # Assert we only got active ones
    assert len(items) >= 1
    for item in items:
        assert item["status"] == "active"
        assert item["candidate"]["full_name"] == "Filter Test User"
        assert item["job_profile"]["title"] == "Filter Test Vacancy"

    # Query inactive interviews only
    response = auth_client.get("/api/interviews/?status=pending")
    assert response.status_code == 200
    data_inactive = response.json()
    items_inactive = data_inactive["items"]
    assert len(items_inactive) >= 1
    pending_uuids = [item["uuid"] for item in items_inactive if item["status"] == "pending"]
    assert len(pending_uuids) >= 1

def test_clear_interview_messages(auth_client, db_session):
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Clear Test User", email="clear@example.com")
    job = JobProfile(title="Clear Test Vacancy", system_prompt="Prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    db_interview = Interview(candidate_id=candidate.id, job_profile_id=job.id, status=InterviewStatus.ACTIVE.value)
    db_session.add(db_interview)
    db_session.commit()

    # Add message
    msg = InterviewMessage(interview_id=db_interview.id, role=MessageRole.AI.value, content="Test message")
    db_session.add(msg)
    db_session.commit()

    # Verify message is there
    assert db_session.query(InterviewMessage).filter(InterviewMessage.interview_id == db_interview.id).count() == 1

    # Call clear
    response = auth_client.post(f"/api/interviews/{db_interview.uuid}/clear_messages")
    assert response.status_code == 200
    assert response.json()["status"] == "success"

    # Verify message is cleared
    assert db_session.query(InterviewMessage).filter(InterviewMessage.interview_id == db_interview.id).count() == 0

def test_get_interview_by_uuid_public(client, db_session):
    # Verify the public candidate endpoint is accessible without authorization
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Bob Candidate", email="bob.candidate@example.com")
    job = JobProfile(title="FastAPI role", system_prompt="Technical prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    interview = Interview(
        uuid=uuid.uuid4(),
        candidate_id=candidate.id,
        job_profile_id=job.id,
        status="active"
    )
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)

    response = client.get(f"/api/interviews/by-uuid/{interview.uuid}")
    assert response.status_code == 200
    assert response.json()["uuid"] == str(interview.uuid)

def test_get_interview_by_uuid_pending_succeeds_without_transition(client, db_session):
    # Verify that a pending interview lookup succeeds without transitioning to active status
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()

    candidate = User(role_id=role.id, full_name="Alice Candidate", email="alice.candidate@example.com")
    job = JobProfile(title="Django role", system_prompt="Django prompt")
    db_session.add_all([candidate, job])
    db_session.commit()

    interview = Interview(
        uuid=uuid.uuid4(),
        candidate_id=candidate.id,
        job_profile_id=job.id,
        status="pending"
    )
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)

    assert interview.status == "pending"
    assert interview.started_at is None

    response = client.get(f"/api/interviews/by-uuid/{interview.uuid}")
    assert response.status_code == 200
    
    # Reload and assert status remains pending
    db_session.refresh(interview)
    assert interview.status == "pending"
    assert interview.started_at is None



def test_interview_endpoints_unauthorized(client):
    # Verify that requesting interview CRUD endpoints without authorization fails with 401
    response = client.get("/api/interviews/")
    assert response.status_code == 401
    
    response = client.post("/api/interviews/", json={})
    assert response.status_code == 401

    response = client.put("/api/interviews/1", json={})
    assert response.status_code == 401

    response = client.delete("/api/interviews/1")
    assert response.status_code == 401

    response = client.post(f"/api/interviews/{uuid.uuid4()}/clear_messages")
    assert response.status_code == 401


def test_create_interview_with_cv(auth_client, db_session):
    from src.models import CandidateCV
    # 1. Setup role and candidate
    role = Role(name="Candidate", description="Interviews candidate")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Candidate Bob", email="bob.cv@example.com")
    db_session.add(candidate)
    db_session.commit()

    # 2. Setup job profile
    job_profile = JobProfile(title="FastAPI vacancy", system_prompt="Answer technical questions.")
    db_session.add(job_profile)
    db_session.commit()

    # 3. Setup candidate CV
    candidate_cv = CandidateCV(
        candidate_id=candidate.id,
        title="My Python CV",
        summary="Expert developer profile.",
        file_path="/media/cvs/bob_cv.pdf"
    )
    db_session.add(candidate_cv)
    db_session.commit()
    db_session.refresh(candidate_cv)

    # 4. Create interview with CV linked
    interview_data = {
        "candidate_id": candidate.id,
        "job_profile_id": job_profile.id,
        "candidate_cv_id": candidate_cv.id,
        "scheduled_at": "2026-06-01T15:00:00"
    }
    response = auth_client.post("/api/interviews/", json=interview_data)
    assert response.status_code == 201

    data = response.json()
    assert data["candidate_id"] == candidate.id
    assert data["candidate_cv_id"] == candidate_cv.id

    # 5. Verify detail endpoint returns the CV
    detail_response = auth_client.get(f"/api/interviews/{data['id']}")
    assert detail_response.status_code == 200
    detail_data = detail_response.json()
    assert detail_data["candidate_cv"] is not None
    assert detail_data["candidate_cv"]["title"] == "My Python CV"


def test_create_interview_invalid_cv(auth_client, db_session):
    from src.models import CandidateCV
    # 1. Setup role, candidate 1, candidate 2
    role = Role(name="Candidate", description="Candidate role")
    db_session.add(role)
    db_session.commit()

    candidate1 = User(role_id=role.id, full_name="Candidate One", email="one.cv@example.com")
    candidate2 = User(role_id=role.id, full_name="Candidate Two", email="two.cv@example.com")
    db_session.add_all([candidate1, candidate2])
    db_session.commit()

    # 2. Setup job profile
    job_profile = JobProfile(title="FastAPI vacancy", system_prompt="Answer technical questions.")
    db_session.add(job_profile)
    db_session.commit()

    # 3. Setup CV belonging to Candidate 2
    cv_candidate2 = CandidateCV(
        candidate_id=candidate2.id,
        title="Candidate 2 CV",
        summary="Summary of candidate 2.",
        file_path="/media/cvs/cand2_cv.pdf"
    )
    db_session.add(cv_candidate2)
    db_session.commit()
    db_session.refresh(cv_candidate2)

    # 4. Request creation of interview for Candidate 1 linking Candidate 2's CV (should fail)
    interview_data = {
        "candidate_id": candidate1.id,
        "job_profile_id": job_profile.id,
        "candidate_cv_id": cv_candidate2.id
    }
    response = auth_client.post("/api/interviews/", json=interview_data)
    assert response.status_code == 400
    assert "not found or does not belong to the candidate" in response.json()["detail"]


def test_interview_candidate_forbidden_and_allowed_email(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user
    from src.models import Partner

    # Setup Partner
    partner = Partner(name="Candidate's Company")
    db_session.add(partner)
    db_session.commit()

    # Setup Candidate user
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
    user = User(role_id=role.id, full_name="Candidate User", email="candidate.user@example.com", is_active=True)
    db_session.add(user)
    db_session.commit()

    # Setup job profile
    job = JobProfile(title="Candidate vacancy", system_prompt="Answer", partner_id=partner.id)
    db_session.add(job)
    db_session.commit()

    # Setup interviews
    interview_own = Interview(candidate_id=user.id, job_profile_id=job.id, status="pending")
    db_session.add(interview_own)
    db_session.commit()

    # Override current user dependency
    app.dependency_overrides[get_current_user] = lambda: user

    # 1. Listing without email filter -> Forbidden (403)
    response = client.get("/api/interviews/")
    assert response.status_code == 403
    assert response.json()["detail"] == "Candidates can only retrieve their own interviews"

    # 2. Listing filtering by another email -> Forbidden (403)
    response = client.get("/api/interviews/?candidate_email=other@example.com")
    assert response.status_code == 403

    # 3. Listing filtering by own email -> Success (200)
    response = client.get("/api/interviews/?candidate_email=candidate.user@example.com")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["id"] == interview_own.id

    # 4. Detail -> Forbidden (403)
    response = client.get(f"/api/interviews/{interview_own.id}")
    assert response.status_code == 403

    # 5. Create -> Forbidden (403)
    response = client.post("/api/interviews/", json={"job_profile_id": job.id})
    assert response.status_code == 403

    # 6. Update -> Forbidden (403)
    response = client.put(f"/api/interviews/{interview_own.id}", json={"status": "active"})
    assert response.status_code == 403

    # 7. Delete -> Forbidden (403)
    response = client.delete(f"/api/interviews/{interview_own.id}")
    assert response.status_code == 403

    # Clear override
    del app.dependency_overrides[get_current_user]

def test_interview_interviewer_partner_restriction(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user
    from src.models import Partner

    # Setup Partner A & Partner B
    partner_a = Partner(name="Partner A")
    partner_b = Partner(name="Partner B")
    db_session.add_all([partner_a, partner_b])
    db_session.commit()

    # Setup Interviewer user from Partner A
    role_interviewer = db_session.query(Role).filter(Role.name == "Interviewer").first()
    if not role_interviewer:
        role_interviewer = Role(name="Interviewer", description="Interviewer role")
        db_session.add(role_interviewer)
        db_session.commit()
    user = User(
        role_id=role_interviewer.id,
        partner_id=partner_a.id,
        full_name="Interviewer Company A",
        email="interviewer.a@example.com",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Setup Candidate and Candidate New
    role_candidate = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role_candidate:
        role_candidate = Role(name="Candidate", description="Candidate role")
        db_session.add(role_candidate)
        db_session.commit()
    candidate = User(role_id=role_candidate.id, full_name="Candidate", email="cand@example.com", is_active=True)
    candidate_new = User(role_id=role_candidate.id, full_name="Candidate New", email="cand_new@example.com", is_active=True)
    db_session.add_all([candidate, candidate_new])
    db_session.commit()

    # Setup job profiles
    job_a = JobProfile(title="Job Company A", system_prompt="Prompt", partner_id=partner_a.id, is_active=True)
    job_b = JobProfile(title="Job Company B", system_prompt="Prompt", partner_id=partner_b.id, is_active=True)
    job_c = JobProfile(title="Job Company B 2", system_prompt="Prompt", partner_id=partner_b.id, is_active=True)
    db_session.add_all([job_a, job_b, job_c])
    db_session.commit()

    # Setup interviews
    int_a = Interview(candidate_id=candidate.id, job_profile_id=job_a.id, status="pending")
    int_b = Interview(candidate_id=candidate.id, job_profile_id=job_b.id, status="pending")
    db_session.add_all([int_a, int_b])
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: user

    # 1. Listing should only return int_a
    response = client.get("/api/interviews/")
    assert response.status_code == 200
    data = response.json()
    assert len(data["items"]) == 1
    assert data["items"][0]["id"] == int_a.id

    # 2. Detail of int_a -> Success (200)
    response = client.get(f"/api/interviews/{int_a.id}")
    assert response.status_code == 200

    # 3. Detail of int_b -> Forbidden (403)
    response = client.get(f"/api/interviews/{int_b.id}")
    assert response.status_code == 403

    # 4. Create interview for job_c -> Forbidden (403)
    response = client.post("/api/interviews/", json={"job_profile_id": job_c.id, "candidate_id": candidate.id})
    assert response.status_code == 403

    # 5. Create interview for job_a with candidate_new -> Success (201)
    response = client.post("/api/interviews/", json={"job_profile_id": job_a.id, "candidate_id": candidate_new.id})
    assert response.status_code == 201

    # 6. Update int_b -> Forbidden (403)
    response = client.put(f"/api/interviews/{int_b.id}", json={"status": "active"})
    assert response.status_code == 403

    # 7. Update int_a to job_b -> Forbidden (403)
    response = client.put(f"/api/interviews/{int_a.id}", json={"job_profile_id": job_b.id})
    assert response.status_code == 403

    # 8. Delete int_b -> Forbidden (403)
    response = client.delete(f"/api/interviews/{int_b.id}")
    assert response.status_code == 403

    # 9. Delete int_a -> Success (200)
    response = client.delete(f"/api/interviews/{int_a.id}")
    assert response.status_code == 200

    del app.dependency_overrides[get_current_user]


def test_interview_candidate_forbidden_latest_active_and_clear_messages(client, db_session):
    from src.main import app
    from src.api.deps import get_current_user
    from src.models import Role, User

    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()
    user = User(role_id=role.id, full_name="Candidate User", email="cand@example.com", is_active=True)
    db_session.add(user)
    db_session.commit()

    app.dependency_overrides[get_current_user] = lambda: user

    # 1. GET /latest/active -> 403
    response = client.get("/api/interviews/latest/active")
    assert response.status_code == 403

    # 2. POST /clear_messages -> 403
    response = client.post(f"/api/interviews/{uuid.uuid4()}/clear_messages")
    assert response.status_code == 403

    del app.dependency_overrides[get_current_user]

