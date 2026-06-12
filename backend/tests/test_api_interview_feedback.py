import pytest
from fastapi import status
from src.main import app
from src.api.deps import get_current_user
from src.models import Role, User, Partner, JobProfile, Interview, InterviewFeedback
from src.schemas.enums import InterviewStatus

def setup_user_with_role(db_session, email, role_name, partner_id=None):
    role = db_session.query(Role).filter(Role.name == role_name).first()
    if not role:
        role = Role(name=role_name, description=f"{role_name} role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)
    
    user = db_session.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            role_id=role.id,
            full_name=f"{role_name} User",
            email=email,
            password_hash="mocked_hash",
            is_active=True,
            partner_id=partner_id
        )
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)
    return user

def test_create_feedback_success_candidate(client, db_session):
    # Setup candidate
    cand_role = setup_user_with_role(db_session, "candidate@example.com", "Candidate")
    
    # Setup job profile
    job_profile = JobProfile(title="Developer", system_prompt="Test")
    db_session.add(job_profile)
    db_session.commit()
    
    # Setup interview
    interview = Interview(candidate_id=cand_role.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    # Mock current user as candidate
    app.dependency_overrides[get_current_user] = lambda: cand_role
    
    try:
        payload = {"rating": 4.5, "comments": "Great interview experience!"}
        response = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert data["rating"] == 4.5
        assert data["comments"] == "Great interview experience!"
        assert data["interview_id"] == interview.id
        assert data["user_id"] == cand_role.id
    finally:
        del app.dependency_overrides[get_current_user]

def test_create_feedback_success_interviewer(client, db_session):
    # Setup partner
    partner = Partner(name="Partner A")
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)
    
    # Setup interviewer and candidate
    interviewer = setup_user_with_role(db_session, "interviewer@example.com", "Interviewer", partner_id=partner.id)
    cand_user = setup_user_with_role(db_session, "cand_int@example.com", "Candidate")
    
    # Setup job profile with partner
    job_profile = JobProfile(title="Developer", system_prompt="Test", partner_id=partner.id)
    db_session.add(job_profile)
    db_session.commit()
    db_session.refresh(job_profile)
    
    # Setup interview
    interview = Interview(candidate_id=cand_user.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    # Mock current user as interviewer
    app.dependency_overrides[get_current_user] = lambda: interviewer
    
    try:
        payload = {"rating": 3.8, "comments": "Candidate had some technical gaps."}
        response = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert data["rating"] == 3.8
        assert data["comments"] == "Candidate had some technical gaps."
        assert data["interview_id"] == interview.id
        assert data["user_id"] == interviewer.id
    finally:
        del app.dependency_overrides[get_current_user]

def test_create_feedback_success_admin(client, db_session):
    admin = setup_user_with_role(db_session, "admin@example.com", "Admin")
    cand_user = setup_user_with_role(db_session, "cand_admin@example.com", "Candidate")
    
    job_profile = JobProfile(title="Manager", system_prompt="Prompt")
    db_session.add(job_profile)
    db_session.commit()
    
    interview = Interview(candidate_id=cand_user.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    app.dependency_overrides[get_current_user] = lambda: admin
    
    try:
        payload = {"rating": 5.0}
        response = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        
        assert response.status_code == 200
        data = response.json()
        assert data["rating"] == 5.0
        assert data["comments"] is None
        assert data["interview_id"] == interview.id
        assert data["user_id"] == admin.id
    finally:
        del app.dependency_overrides[get_current_user]

def test_create_feedback_unauthorized_candidate(client, db_session):
    cand1 = setup_user_with_role(db_session, "cand1@example.com", "Candidate")
    cand2 = setup_user_with_role(db_session, "cand2@example.com", "Candidate")
    
    job_profile = JobProfile(title="Developer", system_prompt="Prompt")
    db_session.add(job_profile)
    db_session.commit()
    
    # Interview for cand2
    interview = Interview(candidate_id=cand2.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    # cand1 tries to leave feedback on cand2's interview
    app.dependency_overrides[get_current_user] = lambda: cand1
    
    try:
        payload = {"rating": 4.0}
        response = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        
        assert response.status_code == 403
        assert "Candidates can only submit feedback for their own interviews." in response.json()["detail"]
    finally:
        del app.dependency_overrides[get_current_user]

def test_create_feedback_unauthorized_interviewer(client, db_session):
    partner_a = Partner(name="Partner A")
    partner_b = Partner(name="Partner B")
    db_session.add_all([partner_a, partner_b])
    db_session.commit()
    
    interviewer_a = setup_user_with_role(db_session, "int_a@example.com", "Interviewer", partner_id=partner_a.id)
    cand_user = setup_user_with_role(db_session, "cand_int_ab@example.com", "Candidate")
    
    # Job profile belongs to Partner B
    job_profile_b = JobProfile(title="Developer", system_prompt="Test", partner_id=partner_b.id)
    db_session.add(job_profile_b)
    db_session.commit()
    
    interview = Interview(candidate_id=cand_user.id, job_profile_id=job_profile_b.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    # Interviewer A tries to leave feedback on Partner B's interview
    app.dependency_overrides[get_current_user] = lambda: interviewer_a
    
    try:
        payload = {"rating": 4.0}
        response = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        
        assert response.status_code == 403
        assert "Interviewers can only submit feedback for interviews within their own partner organization." in response.json()["detail"]
    finally:
        del app.dependency_overrides[get_current_user]

def test_create_feedback_duplicate_error(client, db_session):
    cand = setup_user_with_role(db_session, "dup_cand@example.com", "Candidate")
    job_profile = JobProfile(title="Developer", system_prompt="Test")
    db_session.add(job_profile)
    db_session.commit()
    
    interview = Interview(candidate_id=cand.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    app.dependency_overrides[get_current_user] = lambda: cand
    
    try:
        # First submission
        payload = {"rating": 4.0, "comments": "First comment"}
        response1 = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        assert response1.status_code == 200
        
        # Second submission
        response2 = client.post(f"/api/interviews/{interview.id}/feedback", json=payload)
        assert response2.status_code == 400
        assert "You have already submitted feedback for this interview." in response2.json()["detail"]
    finally:
        del app.dependency_overrides[get_current_user]

def test_create_feedback_invalid_rating(client, db_session):
    cand = setup_user_with_role(db_session, "invalid_rating_cand@example.com", "Candidate")
    job_profile = JobProfile(title="Developer", system_prompt="Test")
    db_session.add(job_profile)
    db_session.commit()
    
    interview = Interview(candidate_id=cand.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    app.dependency_overrides[get_current_user] = lambda: cand
    
    try:
        # Rating too high
        response1 = client.post(f"/api/interviews/{interview.id}/feedback", json={"rating": 6.0})
        assert response1.status_code == 422
        
        # Rating negative
        response2 = client.post(f"/api/interviews/{interview.id}/feedback", json={"rating": -0.5})
        assert response2.status_code == 422
    finally:
        del app.dependency_overrides[get_current_user]

def test_get_feedback_candidate_rules(client, db_session):
    # Setup candidate and interviewer
    cand = setup_user_with_role(db_session, "get_cand@example.com", "Candidate")
    interviewer = setup_user_with_role(db_session, "get_interviewer@example.com", "Interviewer")
    
    job_profile = JobProfile(title="Developer", system_prompt="Test")
    db_session.add(job_profile)
    db_session.commit()
    
    interview = Interview(candidate_id=cand.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    # Add feedbacks from both
    fb_cand = InterviewFeedback(interview_id=interview.id, user_id=cand.id, rating=4.5, comments="Good")
    fb_int = InterviewFeedback(interview_id=interview.id, user_id=interviewer.id, rating=3.5, comments="Fine")
    db_session.add_all([fb_cand, fb_int])
    db_session.commit()
    
    # Candidate view
    app.dependency_overrides[get_current_user] = lambda: cand
    try:
        response = client.get(f"/api/interviews/{interview.id}/feedback")
        assert response.status_code == 200
        data = response.json()
        # Candidate should only see their own feedback
        assert len(data) == 1
        assert data[0]["user_id"] == cand.id
        assert data[0]["rating"] == 4.5
    finally:
        del app.dependency_overrides[get_current_user]
        
    # Another candidate trying to view
    cand_other = setup_user_with_role(db_session, "other_cand@example.com", "Candidate")
    app.dependency_overrides[get_current_user] = lambda: cand_other
    try:
        response = client.get(f"/api/interviews/{interview.id}/feedback")
        assert response.status_code == 403
        assert "Candidates can only view their own feedback for this interview." in response.json()["detail"]
    finally:
        del app.dependency_overrides[get_current_user]

def test_get_feedback_interviewer_rules(client, db_session):
    partner = Partner(name="Partner A")
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)
    
    cand = setup_user_with_role(db_session, "cand_gi@example.com", "Candidate")
    interviewer = setup_user_with_role(db_session, "int_gi@example.com", "Interviewer", partner_id=partner.id)
    
    # Job profile belongs to Partner A
    job_profile = JobProfile(title="Developer", system_prompt="Test", partner_id=partner.id)
    db_session.add(job_profile)
    db_session.commit()
    
    interview = Interview(candidate_id=cand.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    # Add feedback
    fb = InterviewFeedback(interview_id=interview.id, user_id=cand.id, rating=4.0)
    db_session.add(fb)
    db_session.commit()
    
    # Partner A Interviewer view -> should see feedback
    app.dependency_overrides[get_current_user] = lambda: interviewer
    try:
        response = client.get(f"/api/interviews/{interview.id}/feedback")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["user_id"] == cand.id
    finally:
        del app.dependency_overrides[get_current_user]
        
    # Partner B Interviewer view -> should be forbidden
    partner_b = Partner(name="Partner B")
    db_session.add(partner_b)
    db_session.commit()
    interviewer_b = setup_user_with_role(db_session, "int_b_gi@example.com", "Interviewer", partner_id=partner_b.id)
    
    app.dependency_overrides[get_current_user] = lambda: interviewer_b
    try:
        response = client.get(f"/api/interviews/{interview.id}/feedback")
        assert response.status_code == 403
        assert "Interviewers can only view feedback for interviews within their own partner organization." in response.json()["detail"]
    finally:
        del app.dependency_overrides[get_current_user]

def test_get_feedback_admin_rules(client, db_session):
    admin = setup_user_with_role(db_session, "admin_get@example.com", "Admin")
    cand = setup_user_with_role(db_session, "cand_admin_get@example.com", "Candidate")
    
    job_profile = JobProfile(title="Developer", system_prompt="Test")
    db_session.add(job_profile)
    db_session.commit()
    
    interview = Interview(candidate_id=cand.id, job_profile_id=job_profile.id, status=InterviewStatus.PENDING.value)
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    
    fb = InterviewFeedback(interview_id=interview.id, user_id=cand.id, rating=4.0)
    db_session.add(fb)
    db_session.commit()
    
    app.dependency_overrides[get_current_user] = lambda: admin
    try:
        response = client.get(f"/api/interviews/{interview.id}/feedback")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 1
        assert data[0]["user_id"] == cand.id
    finally:
        del app.dependency_overrides[get_current_user]
