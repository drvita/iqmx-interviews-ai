from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from src.schemas.partner import PartnerResponse

class JobProfileBase(BaseModel):
    title: str = Field(..., max_length=255, description="Title of the job profile/position")
    description: str | None = Field(None, description="Optional description of the position")
    short_description: str | None = Field(None, max_length=255, description="A brief introduction/description of the profile")
    max_messages: int | None = Field(None, description="Max conversation rounds allowed")
    system_prompt: str = Field(..., description="System instructions given to the LLM agent for this job role")
    is_active: bool = Field(True, description="Whether the job profile is active")
    partner_id: int | None = Field(None, description="Foreign key to the partner company")
    start_at: datetime | None = Field(None, description="Start date/time of the vacancy validity")
    end_at: datetime | None = Field(None, description="End date/time of the vacancy validity")

class JobProfileCreate(JobProfileBase):
    partner_id: int | None = Field(None, description="Foreign key to the partner company")
    created_by: int | None = Field(None, description="ID of the user who created this job profile")

class JobProfileUpdate(BaseModel):
    title: str | None = Field(None, max_length=255, description="Title of the job profile/position")
    description: str | None = Field(None, description="Optional description of the position")
    short_description: str | None = Field(None, max_length=255, description="A brief introduction/description of the profile")
    max_messages: int | None = Field(None, description="Max conversation rounds allowed")
    system_prompt: str | None = Field(None, description="System instructions given to the LLM agent for this job role")
    is_active: bool | None = Field(None, description="Whether the job profile is active")
    created_by: int | None = Field(None, description="ID of the user who created this job profile")
    partner_id: int | None = Field(None, description="Optional foreign key to the partner company")
    start_at: datetime | None = Field(None, description="Start date/time of the vacancy validity")
    end_at: datetime | None = Field(None, description="End date/time of the vacancy validity")

import uuid


class JobProfileResponse(JobProfileBase):
    id: int
    uuid: uuid.UUID
    created_by: int | None = Field(None, description="ID of the user who created this job profile")
    created_at: datetime
    updated_at: datetime
    partner: PartnerResponse | None = None

    model_config = ConfigDict(from_attributes=True)


class JobProfileListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[JobProfileResponse]


class PublicJobProfileResponse(BaseModel):
    id: int
    uuid: uuid.UUID
    title: str = Field(..., max_length=255, description="Title of the job profile/position")
    description: str | None = Field(None, description="Optional description of the position")
    short_description: str | None = Field(None, max_length=255, description="A brief introduction/description of the profile")
    created_at: datetime
    tag: str | None = Field(None, description="Dynamic tag like 'new', 'hot', 'ending_soon', or 'premium'")

    model_config = ConfigDict(from_attributes=True)


class PublicJobProfileListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[PublicJobProfileResponse]

