import uuid
from datetime import datetime, timezone
import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

# Import Pydantic schemas
from src.schemas import (
    RoleCreate,
    RoleResponse,
    UserCreate,
    UserResponse,
    JobProfileCreate,
    JobProfileResponse,
    InterviewCreate,
    InterviewUpdate,
    InterviewResponse,
    InterviewMessageCreate,
    InterviewMessageResponse,
    InterviewStatus,
    MessageRole,
)

# Import SQLAlchemy models
from src.models import Role, User, JobProfile, Interview, InterviewMessage


# ==============================================================================
# PYDANTIC SCHEMA TESTS
# ==============================================================================

def test_pydantic_role_validation():
    # Valid
    role_data = {"name": "Admin", "description": "System Administrator"}
    schema = RoleCreate(**role_data)
    assert schema.name == "Admin"
    assert schema.description == "System Administrator"

    # Too long name (max 50 chars)
    bad_data = {"name": "A" * 51, "description": "Too long name"}
    with pytest.raises(ValidationError):
        RoleCreate(**bad_data)


def test_pydantic_user_validation():
    # Valid
    user_data = {
        "role_id": 1,
        "full_name": "John Doe",
        "email": "john@example.com",
        "is_active": True,
        "password": "secure_password_123"
    }
    schema = UserCreate(**user_data)
    assert schema.email == "john@example.com"
    assert schema.password == "secure_password_123"



def test_pydantic_interview_enum_validation():
    # Valid
    interview_data = {
        "status": "pending"
    }
    schema = InterviewUpdate(**interview_data)
    assert schema.status == InterviewStatus.PENDING

    # Invalid status
    bad_data = {
        "status": "invalid_status_value"
    }
    with pytest.raises(ValidationError):
        InterviewUpdate(**bad_data)


def test_pydantic_message_enum_validation():
    # Valid role
    msg_data = {
        "interview_id": 1,
        "role": "ai",
        "content": "Hello, candidate!",
        "metadata": {"tokens": 20}
    }
    schema = InterviewMessageCreate(**msg_data)
    assert schema.role == MessageRole.AI

    # Invalid role
    bad_data = {
        "interview_id": 1,
        "role": "system",  # Only 'human' or 'ai' are valid
        "content": "Hello"
    }
    with pytest.raises(ValidationError):
        InterviewMessageCreate(**bad_data)


# ==============================================================================
# SQLALCHEMY ORM TESTS
# ==============================================================================

def test_sqlalchemy_crud_flow(db_session):
    # 1. Create Role
    admin_role = Role(name="Interviewer", description="Conducts interviews")
    db_session.add(admin_role)
    db_session.commit()
    db_session.refresh(admin_role)
    assert admin_role.id is not None
    assert admin_role.name == "Interviewer"

    # 2. Create User
    user = User(
        role_id=admin_role.id,
        full_name="Alice Smith",
        email="alice@example.com",
        password_hash="hashed_pwd"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    assert user.id is not None
    assert user.role.name == "Interviewer"

    # 3. Create Job Profile
    job = JobProfile(
        created_by=user.id,
        title="Python Engineer",
        description="FastAPI expert",
        system_prompt="You are an expert technical interviewer..."
    )
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)
    assert job.id is not None
    assert job.creator.full_name == "Alice Smith"

    # 4. Create Interview
    interview_uuid = uuid.uuid4()
    interview = Interview(
        uuid=interview_uuid,
        candidate_id=user.id,
        job_profile_id=job.id,
        created_by=user.id,
        status="pending"
    )
    db_session.add(interview)
    db_session.commit()
    db_session.refresh(interview)
    assert interview.id is not None
    assert interview.uuid == interview_uuid
    assert interview.candidate.full_name == "Alice Smith"

    # 5. Create Interview Message
    message = InterviewMessage(
        interview_id=interview.id,
        role="assistant",
        content="Welcome to the interview! Please tell me about yourself.",
        message_metadata={"end": False, "tokens": 45}
    )
    db_session.add(message)
    db_session.commit()
    db_session.refresh(message)
    assert message.id is not None
    assert message.interview.uuid == interview_uuid
    assert message.message_metadata == {"end": False, "tokens": 45}

    # Verify relationships are loaded properly
    assert len(interview.messages) == 1
    assert interview.messages[0].content == "Welcome to the interview! Please tell me about yourself."


def test_sqlalchemy_cascade_on_delete_interview(db_session):
    # Setup: Create role, user, job profile, interview, and message
    role = Role(name="CandidateRole", description="Test candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="Bob", email="bob@example.com")
    db_session.add(candidate)
    db_session.commit()

    job = JobProfile(title="QA", system_prompt="Test prompt")
    db_session.add(job)
    db_session.commit()

    interview = Interview(
        uuid=uuid.uuid4(),
        candidate_id=candidate.id,
        job_profile_id=job.id,
        status="active"
    )
    db_session.add(interview)
    db_session.commit()

    message = InterviewMessage(
        interview_id=interview.id,
        role="user",
        content="Hello!"
    )
    db_session.add(message)
    db_session.commit()

    message_id = message.id
    interview_id = interview.id

    # Verify they exist
    assert db_session.query(InterviewMessage).filter_by(id=message_id).first() is not None

    # Delete the interview
    db_session.delete(interview)
    db_session.commit()

    # Verify that the message was cascade deleted
    assert db_session.query(InterviewMessage).filter_by(id=message_id).first() is None
    assert db_session.query(Interview).filter_by(id=interview_id).first() is None


def test_sqlalchemy_restrict_on_delete_role(db_session):
    role = Role(name="Un-deletable Role", description="Should raise integrity error if deleted with active users")
    db_session.add(role)
    db_session.commit()

    user = User(role_id=role.id, full_name="Bob", email="bob2@example.com")
    db_session.add(user)
    db_session.commit()

    # Attempt to delete the role
    db_session.delete(role)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


# ==============================================================================
# PYDANTIC FROM_ATTRIBUTES INTEGRATION TESTS
# ==============================================================================

def test_pydantic_from_sqlalchemy_models(db_session):
    role = Role(name="Staff", description="Regular staff member")
    db_session.add(role)
    db_session.commit()
    db_session.refresh(role)

    # Convert to Pydantic
    pydantic_role = RoleResponse.model_validate(role)
    assert pydantic_role.id == role.id
    assert pydantic_role.name == "Staff"
    assert isinstance(pydantic_role.created_at, datetime)


def test_pydantic_from_sqlalchemy_message_alias(db_session):
    # Setup
    role = Role(name="CandidateRoleAlias", description="Test candidate role")
    db_session.add(role)
    db_session.commit()

    candidate = User(role_id=role.id, full_name="John Alias", email="alias@example.com")
    db_session.add(candidate)
    db_session.commit()

    job = JobProfile(title="Frontend Engineer", system_prompt="Prompt")
    db_session.add(job)
    db_session.commit()

    interview = Interview(
        uuid=uuid.uuid4(),
        candidate_id=candidate.id,
        job_profile_id=job.id,
        status="active"
    )
    db_session.add(interview)
    db_session.commit()

    message = InterviewMessage(
        interview_id=interview.id,
        role="ai",
        content="Welcome!",
        message_metadata={"tokens": 12, "model": "gemini-3.5"}
    )
    db_session.add(message)
    db_session.commit()
    db_session.refresh(message)

    # Validate that Pydantic reads from `message_metadata` ORM attribute and serializes as `metadata`
    pydantic_msg = InterviewMessageResponse.model_validate(message)
    assert pydantic_msg.id == message.id
    assert pydantic_msg.metadata == {"tokens": 12, "model": "gemini-3.5"}
    
    # Assert serialization output dictionary contains "metadata" key instead of "message_metadata"
    dumped = pydantic_msg.model_dump(by_alias=True)
    assert "metadata" in dumped
    assert "message_metadata" not in dumped
    assert dumped["metadata"] == {"tokens": 12, "model": "gemini-3.5"}


def test_new_models_relations(db_session):
    from src.models import Partner, Profile, Session, CandidateCV

    # 1. Create Partner
    partner = Partner(name="Test Partner")
    db_session.add(partner)
    db_session.commit()
    db_session.refresh(partner)
    assert partner.id is not None
    assert partner.name == "Test Partner"

    # 2. Create Role for Test User
    role = Role(name="TestInterviewer", description="Test interviewer role")
    db_session.add(role)
    db_session.commit()

    # 3. Create User linked to Partner
    user = User(
        role_id=role.id,
        partner_id=partner.id,
        full_name="Interviewer User Test",
        email="test_interviewer@example.com"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    assert user.id is not None
    assert user.partner.name == "Test Partner"

    # 4. Create Profile
    profile = Profile(
        user_id=user.id,
        preferred_language="en",
        config={"theme": "dark"}
    )
    db_session.add(profile)
    db_session.commit()
    db_session.refresh(profile)
    assert profile.id is not None
    assert user.profile.preferred_language == "en"
    assert user.profile.config == {"theme": "dark"}

    # 5. Create Sessions
    session1 = Session(
        user_id=user.id,
        ip_address="127.0.0.1",
        user_agent="Mozilla/5.0",
        token="some_session_token_1"
    )
    session2 = Session(
        user_id=user.id,
        ip_address="10.0.0.1",
        user_agent="Safari/5.0",
        token="some_session_token_2"
    )
    db_session.add(session1)
    db_session.add(session2)
    db_session.commit()
    assert len(user.sessions) == 2
    assert user.sessions[0].token == "some_session_token_1"

    # 6. Create CVs
    cv1 = CandidateCV(
        candidate_id=user.id,
        title="Resume 1",
        summary="Expert Python dev resume",
        file_path="/media/cvs/resume1.pdf"
    )
    cv2 = CandidateCV(
        candidate_id=user.id,
        title="Resume 2",
        summary="Secondary resume",
        file_path="/media/cvs/resume2.pdf"
    )
    db_session.add(cv1)
    db_session.add(cv2)
    db_session.commit()
    assert len(user.cvs) == 2
    assert user.cvs[0].file_path == "/media/cvs/resume1.pdf"

    # 7. Create Job Profile associated with Partner
    job = JobProfile(
        created_by=user.id,
        partner_id=partner.id,
        title="Python Developer vacancies",
        system_prompt="Ask python questions"
    )
    db_session.add(job)
    db_session.commit()
    db_session.refresh(job)
    assert job.partner.name == "Test Partner"
    assert len(partner.job_profiles) == 1
    assert partner.job_profiles[0].title == "Python Developer vacancies"

    # 8. Test Cascade deletes
    user_id = user.id
    profile_id = profile.id
    s1_id = session1.id
    cv1_id = cv1.id

    db_session.delete(user)
    db_session.commit()

    # User, Profile, Sessions, and CVs should be cascade deleted
    assert db_session.query(User).filter_by(id=user_id).first() is None
    assert db_session.query(Profile).filter_by(id=profile_id).first() is None
    assert db_session.query(Session).filter_by(id=s1_id).first() is None
    assert db_session.query(CandidateCV).filter_by(id=cv1_id).first() is None

    # Partner and JobProfile should NOT be deleted
    assert db_session.query(Partner).filter_by(id=partner.id).first() is not None
    assert db_session.query(JobProfile).filter_by(id=job.id).first() is not None


