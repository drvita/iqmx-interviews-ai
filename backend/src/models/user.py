from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.db.session import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    role_id: Mapped[int] = mapped_column(Integer, ForeignKey("roles.id", ondelete="RESTRICT"), nullable=False, index=True)
    partner_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("partners.id", ondelete="SET NULL"), nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True, unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        nullable=False, 
        default=datetime.utcnow, 
        onupdate=datetime.utcnow
    )

    # Relationships
    role: Mapped["Role"] = relationship("Role", back_populates="users")
    partner: Mapped["Partner | None"] = relationship("Partner", back_populates="users")
    profile: Mapped["Profile"] = relationship("Profile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    sessions: Mapped[list["Session"]] = relationship("Session", back_populates="user", cascade="all, delete-orphan")
    identities: Mapped[list["UserIdentity"]] = relationship("UserIdentity", back_populates="user", cascade="all, delete-orphan")
    cvs: Mapped[list["CandidateCV"]] = relationship("CandidateCV", back_populates="candidate", cascade="all, delete-orphan")
    
    job_profiles: Mapped[list["JobProfile"]] = relationship(
        "JobProfile", 
        back_populates="creator"
    )
    
    interviews_as_candidate: Mapped[list["Interview"]] = relationship(
        "Interview", 
        foreign_keys="[Interview.candidate_id]",
        back_populates="candidate"
    )
    
    interviews_created: Mapped[list["Interview"]] = relationship(
        "Interview", 
        foreign_keys="[Interview.created_by]",
        back_populates="creator"
    )
