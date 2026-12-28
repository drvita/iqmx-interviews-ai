from datetime import datetime

from pydantic import BaseModel, Field

from src.schemas.user import UserResponse


class InterviewFeedbackCreate(BaseModel):
    rating: float = Field(..., ge=0.0, le=5.0, description="Feedback rating score from 0.0 to 5.0")
    comments: str | None = Field(None, max_length=1000, description="Optional comments or observations")

class InterviewFeedbackResponse(BaseModel):
    id: int
    interview_id: int
    user_id: int
    rating: float
    comments: str | None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class InterviewFeedbackDetailResponse(InterviewFeedbackResponse):
    user: UserResponse | None = None
