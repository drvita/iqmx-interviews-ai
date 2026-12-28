from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from src.schemas.enums import MessageRole


# General schemas for InterviewMessage database models (expected by src/schemas/__init__.py)
class InterviewMessageBase(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        from_attributes=True
    )

    role: MessageRole = Field(..., description="Role of the message creator (user or assistant)")
    content: str = Field(..., min_length=1, description="Content of the message")
    metadata: dict[str, Any] | None = Field(
        None,
        validation_alias="message_metadata",
        serialization_alias="metadata",
        description="Metadata associated with the message"
    )
    audio_url: str | None = Field(None, max_length=512, description="Storage path to the voice audio file")
    latency_ms: int | None = Field(None, description="Latency of the response in milliseconds")

class InterviewMessageCreate(InterviewMessageBase):
    pass

class InterviewMessageResponse(InterviewMessageBase):
    id: int
    interview_id: int
    created_at: datetime

# Endpoint-specific validation schemas for POST /api/interviews/{UUID}/messages
class MessageCreate(BaseModel):
    message: str = Field(..., min_length=1, description="Text message sent by the candidate")

class MessageResponse(BaseModel):
    next_question: str = Field(..., description="The next question asked by the interviewer assistant")
    is_closed: bool = Field(..., description="Whether the interview session is completed and closed")

class InterviewMessageListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[InterviewMessageResponse]
