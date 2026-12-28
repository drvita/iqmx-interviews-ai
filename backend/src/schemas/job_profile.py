from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.schemas.partner import PartnerResponse


def validate_start_at_field(v: datetime | None) -> datetime | None:
    if v is not None:
        # Format to 00:00:00
        v = v.replace(hour=0, minute=0, second=0, microsecond=0)
        # Compare dates to allow today's date
        current_date = datetime.now(v.tzinfo).date() if v.tzinfo else datetime.utcnow().date()
        if v.date() < current_date:
            raise ValueError("La fecha de inicio no puede estar en el pasado.")
    return v

def validate_end_at_field(v: datetime | None) -> datetime | None:
    if v is not None:
        # Format to 23:59:59
        v = v.replace(hour=23, minute=59, second=59, microsecond=999999)
        # Compare dates to allow today's date
        current_date = datetime.now(v.tzinfo).date() if v.tzinfo else datetime.utcnow().date()
        if v.date() < current_date:
            raise ValueError("La fecha de vencimiento no puede estar en el pasado.")
    return v

def validate_start_end_dates(start: datetime | None, end: datetime | None):
    if start is not None and end is not None:
        if end < start:
            raise ValueError("La fecha de vencimiento (fin) no puede ser menor que la fecha de inicio.")


# ---------------------------------------------------------------------------
# Input schemas (validators run only here, on CREATE and UPDATE requests)
# ---------------------------------------------------------------------------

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

    @field_validator("start_at")
    @classmethod
    def val_start(cls, v: datetime | None) -> datetime | None:
        return validate_start_at_field(v)

    @field_validator("end_at")
    @classmethod
    def val_end(cls, v: datetime | None) -> datetime | None:
        return validate_end_at_field(v)

    @model_validator(mode="after")
    def val_dates(self) -> "JobProfileBase":
        validate_start_end_dates(self.start_at, self.end_at)
        return self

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

    @field_validator("start_at")
    @classmethod
    def val_start(cls, v: datetime | None) -> datetime | None:
        return validate_start_at_field(v)

    @field_validator("end_at")
    @classmethod
    def val_end(cls, v: datetime | None) -> datetime | None:
        return validate_end_at_field(v)

    @model_validator(mode="after")
    def val_dates(self) -> "JobProfileUpdate":
        validate_start_end_dates(self.start_at, self.end_at)
        return self


import uuid

# ---------------------------------------------------------------------------
# Response schema (NO validators — avoids crashing on historic/past dates)
# ---------------------------------------------------------------------------

class JobProfileResponse(BaseModel):
    """
    Response schema for JobProfile.
    Inherits directly from BaseModel (NOT JobProfileBase) to avoid running
    input validators (date-in-the-past checks) during response serialization.
    Records already saved in the DB may have start_at/end_at in the past,
    which is perfectly valid for historical data.
    """
    id: int
    uuid: uuid.UUID
    title: str
    description: str | None = None
    short_description: str | None = None
    max_messages: int | None = None
    system_prompt: str | None = None
    is_active: bool
    partner_id: int | None = None
    start_at: datetime | None = None
    end_at: datetime | None = None
    created_by: int | None = None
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

