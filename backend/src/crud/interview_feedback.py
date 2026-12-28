from sqlalchemy.orm import Session, joinedload

from src.models.interview_feedback import InterviewFeedback
from src.schemas.interview_feedback import InterviewFeedbackCreate


def create_feedback(
    db: Session, 
    feedback_in: InterviewFeedbackCreate, 
    interview_id: int, 
    user_id: int
) -> InterviewFeedback:
    db_feedback = InterviewFeedback(
        interview_id=interview_id,
        user_id=user_id,
        rating=feedback_in.rating,
        comments=feedback_in.comments
    )
    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)
    return db_feedback

def get_feedbacks_by_interview(db: Session, interview_id: int) -> list[InterviewFeedback]:
    return (
        db.query(InterviewFeedback)
        .options(joinedload(InterviewFeedback.user))
        .filter(InterviewFeedback.interview_id == interview_id)
        .order_by(InterviewFeedback.id.asc())
        .all()
    )

def get_feedback_by_user_and_interview(
    db: Session, 
    interview_id: int, 
    user_id: int
) -> InterviewFeedback | None:
    return (
        db.query(InterviewFeedback)
        .filter(
            InterviewFeedback.interview_id == interview_id,
            InterviewFeedback.user_id == user_id
        )
        .first()
    )
