from datetime import datetime
from uuid import UUID as PyUUID
from uuid import uuid4

from sqlalchemy import UUID, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.db.session import Base
from src.schemas.enums import InterviewStatus


class Interview(Base):
    __tablename__ = "interviews"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    uuid: Mapped[PyUUID] = mapped_column(
        UUID(as_uuid=True), 
        unique=True, 
        nullable=False, 
        default=uuid4,
        index=True
    )
    candidate_id: Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("users.id", ondelete="RESTRICT"), 
        nullable=False, 
        index=True
    )
    job_profile_id: Mapped[int] = mapped_column(
        Integer, 
        ForeignKey("job_profiles.id", ondelete="RESTRICT"), 
        nullable=False, 
        index=True
    )
    created_by: Mapped[int | None] = mapped_column(
        Integer, 
        ForeignKey("users.id", ondelete="SET NULL"), 
        nullable=True
    )
    candidate_cv_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("candidate_cvs.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    status: Mapped[str] = mapped_column(
        String(20), 
        nullable=False, 
        default=InterviewStatus.PENDING.value,
        index=True
    )
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    score: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    cv_screening_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        nullable=False, 
        default=datetime.utcnow, 
        onupdate=datetime.utcnow
    )

    # Relationships
    candidate: Mapped["User"] = relationship(
        "User", 
        foreign_keys=[candidate_id],
        back_populates="interviews_as_candidate"
    )
    job_profile: Mapped["JobProfile"] = relationship(
        "JobProfile", 
        back_populates="interviews"
    )
    candidate_cv: Mapped["CandidateCV"] = relationship("CandidateCV")
    creator: Mapped["User"] = relationship(
        "User", 
        foreign_keys=[created_by],
        back_populates="interviews_created"
    )
    messages: Mapped[list["InterviewMessage"]] = relationship(
        "InterviewMessage",
        back_populates="interview",
        cascade="all, delete-orphan",
        passive_deletes=True
    )
    feedbacks: Mapped[list["InterviewFeedback"]] = relationship(
        "InterviewFeedback",
        back_populates="interview",
        cascade="all, delete-orphan",
        passive_deletes=True
    )
