from sqlalchemy.orm import Session

from src.models.interview import Interview
from src.schemas.interview import InterviewCreate, InterviewUpdate


def get_interview(db: Session, interview_id: int) -> Interview | None:
    return db.query(Interview).filter(Interview.id == interview_id).first()

def get_interviews(db: Session, skip: int = 0, limit: int = 100) -> list[Interview]:
    return db.query(Interview).offset(skip).limit(limit).all()

def create_interview(db: Session, interview: InterviewCreate) -> Interview:
    db_interview = Interview(
        uuid=interview.uuid,
        candidate_id=interview.candidate_id,
        job_profile_id=interview.job_profile_id,
        created_by=interview.created_by,
        scheduled_at=interview.scheduled_at,
        started_at=interview.started_at,
        completed_at=interview.completed_at,
        score=interview.score,
        summary=interview.summary,
        candidate_cv_id=interview.candidate_cv_id,
    )
    # Apply status override from screening (rejected, screening_error)
    if interview.status is not None:
        db_interview.status = interview.status.value
    if interview.rejection_reason is not None:
        db_interview.rejection_reason = interview.rejection_reason
    if interview.cv_screening_feedback is not None:
        db_interview.cv_screening_feedback = interview.cv_screening_feedback
    db.add(db_interview)
    db.commit()
    db.refresh(db_interview)
    return db_interview

def update_interview(db: Session, db_interview: Interview, interview: InterviewUpdate) -> Interview:
    update_data = interview.model_dump(exclude_unset=True)
    
    # Convert Enum value if status is in update_data
    if "status" in update_data and update_data["status"] is not None:
        update_data["status"] = update_data["status"].value

    for field, value in update_data.items():
        setattr(db_interview, field, value)
        
    db.add(db_interview)
    db.commit()
    db.refresh(db_interview)
    return db_interview

def delete_interview(db: Session, interview_id: int) -> Interview | None:
    db_interview = db.query(Interview).filter(Interview.id == interview_id).first()
    if db_interview:
        db.delete(db_interview)
        db.commit()
    return db_interview


from src.models.interview_message import InterviewMessage


def create_interview_message(
    db: Session, 
    interview_id: int, 
    role: str, 
    content: str, 
    audio_url: str | None = None, 
    latency_ms: int | None = None,
    message_metadata: dict | None = None
) -> InterviewMessage:
    db_msg = InterviewMessage(
        interview_id=interview_id,
        role=role,
        content=content,
        audio_url=audio_url,
        latency_ms=latency_ms,
        message_metadata=message_metadata
    )
    db.add(db_msg)
    db.commit()
    db.refresh(db_msg)
    return db_msg


def get_interview_messages_history(db: Session, interview_id: int, limit: int = 6) -> list[InterviewMessage]:
    db_history = (
        db.query(InterviewMessage)
        .filter(InterviewMessage.interview_id == interview_id)
        .order_by(InterviewMessage.id.desc())
        .limit(limit)
        .all()
    )
    return list(reversed(db_history))

