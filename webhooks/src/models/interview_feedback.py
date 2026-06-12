from datetime import datetime
from sqlalchemy import String, DateTime, ForeignKey, Integer, Text, Float, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from src.db.session import Base

class InterviewFeedback(Base):
    __tablename__ = "interview_feedbacks"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    interview_id: Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("interviews.id", ondelete="CASCADE"), 
        nullable=False, 
        index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("users.id", ondelete="CASCADE"), 
        nullable=False, 
        index=True
    )
    rating: Mapped[float] = mapped_column(Float, nullable=False)
    comments: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        nullable=False, 
        default=datetime.utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        nullable=False, 
        default=datetime.utcnow, 
        onupdate=datetime.utcnow
    )

    # Unique constraint: only one feedback per user per interview
    __table_args__ = (
        UniqueConstraint("interview_id", "user_id", name="uq_interview_feedback_user"),
    )

    # Relationships
    interview: Mapped["Interview"] = relationship("Interview", back_populates="feedbacks")
    user: Mapped["User"] = relationship("User")
