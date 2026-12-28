from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from src.schemas.enums import InterviewStatus


class InterviewBase(BaseModel):
    candidate_id: int = Field(..., description="ID of the candidate (user)")
    job_profile_id: int = Field(..., description="ID of the job profile vacancy")
    candidate_cv_id: int | None = Field(None, description="Optional associated Candidate CV ID")
    scheduled_at: datetime | None = Field(None, description="When the interview is scheduled to happen")
    started_at: datetime | None = Field(None, description="When the interview actually started")
    completed_at: datetime | None = Field(None, description="When the interview was completed")
    score: float | None = Field(None, description="Final score generated asynchronously by the evaluation observer")
    summary: str | None = Field(None, description="A short summary of strengths and weaknesses")

class InterviewCreate(InterviewBase):
    uuid: UUID | None = Field(None, description="Public UUID for the interview URL (optional, defaults to generated UUID)")
    created_by: int | None = Field(None, description="ID of the user who created/scheduled this interview")
    status: InterviewStatus | None = Field(None, description="Override status (e.g. rejected from screening)")
    rejection_reason: str | None = Field(None, description="Reason for rejection from CV screening")
    cv_screening_feedback: str | None = Field(None, description="AI feedback from CV screening")

class InterviewUpdate(BaseModel):
    candidate_id: int | None = Field(None, description="ID of the candidate (user)")
    job_profile_id: int | None = Field(None, description="ID of the job profile vacancy")
    status: InterviewStatus | None = Field(None, description="Current status of the interview")
    scheduled_at: datetime | None = Field(None, description="When the interview is scheduled to happen")
    started_at: datetime | None = Field(None, description="When the interview actually started")
    completed_at: datetime | None = Field(None, description="When the interview was completed")
    created_by: int | None = Field(None, description="ID of the user who created/scheduled this interview")
    score: float | None = Field(None, description="Final score generated asynchronously by the evaluation observer")
    summary: str | None = Field(None, description="A short summary of strengths and weaknesses")

class InterviewResponse(InterviewBase):
    id: int
    uuid: UUID
    status: InterviewStatus = Field(InterviewStatus.PENDING, description="Current status of the interview")
    created_by: int | None = Field(None, description="ID of the user who created/scheduled this interview")
    rejection_reason: str | None = Field(None, description="Reason for rejection from CV screening")
    cv_screening_feedback: str | None = Field(None, description="AI feedback from CV screening")
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


from src.schemas.job_profile import JobProfileResponse
from src.schemas.user import CandidateCVResponse, UserResponse


class InterviewDetailResponse(InterviewResponse):
    candidate: UserResponse | None = None
    job_profile: JobProfileResponse | None = None
    candidate_cv: CandidateCVResponse | None = None

class InterviewListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[InterviewDetailResponse]



