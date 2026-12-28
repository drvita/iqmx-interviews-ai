from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from src.schemas.partner import PartnerResponse
from src.schemas.role import RoleResponse


class UserBase(BaseModel):
    role_id: int = Field(..., description="Foreign key to the role of the user")
    partner_id: int | None = Field(None, description="Optional foreign key to the partner company")
    full_name: str = Field(..., max_length=255, description="User's full name")
    email: str = Field(..., max_length=255, description="Unique email address")
    is_active: bool = Field(True, description="Whether the user account is active")

class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=255, description="Plain text password for the user")

class UserUpdate(BaseModel):
    role_id: int | None = Field(None, description="Foreign key to the role of the user")
    partner_id: int | None = Field(None, description="Optional foreign key to the partner company")
    full_name: str | None = Field(None, max_length=255, description="User's full name")
    email: str | None = Field(None, max_length=255, description="Unique email address")
    is_active: bool | None = Field(None, description="Whether the user account is active")
    password: str | None = Field(None, min_length=6, max_length=255, description="Optional new plain text password to update")
    birth_date: date | None = Field(None, description="Optional birth date update")
    gender: str | None = Field(None, description="Optional gender update ('male', 'female', 'other', 'prefer_not_to_say')")
    preferred_language: str | None = Field(None, description="Optional preferred language update ('en', 'es')")


class UserResponse(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime
    role: RoleResponse | None = None
    partner: PartnerResponse | None = None

    model_config = ConfigDict(from_attributes=True)


from pydantic import field_validator


class ProfileBase(BaseModel):
    birth_date: date | None = None
    preferred_language: str = Field("es", description="Language preference ('en' or 'es')")
    gender: str | None = Field(None, description="Gender preference ('male', 'female', 'other', 'prefer_not_to_say')")

    @field_validator("preferred_language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        if v not in ["en", "es"]:
            raise ValueError("Preferred language must be 'en' or 'es'")
        return v

    @field_validator("birth_date")
    @classmethod
    def validate_birth_date(cls, v: date | None) -> date | None:
        if v and v > date.today():
            raise ValueError("Birth date cannot be in the future")
        return v

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v: str | None) -> str | None:
        if v is not None and v not in ["male", "female", "other", "prefer_not_to_say"]:
            raise ValueError("Gender must be one of 'male', 'female', 'other', 'prefer_not_to_say'")
        return v

class ProfileCreateUpdate(ProfileBase):
    full_name: str | None = Field(None, max_length=255, description="User's full name")

class ProfileResponse(BaseModel):
    """
    Response schema — inherits directly from BaseModel (NOT ProfileBase)
    to avoid running input validators on serialization of legacy/historic DB data.
    """
    id: int
    user_id: int
    birth_date: date | None = None
    preferred_language: str = "es"
    gender: str | None = None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


class UserIdentityResponse(BaseModel):
    id: int
    provider: str
    provider_user_id: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class UserDetailResponse(UserResponse):
    profile: ProfileResponse | None = None
    identities: list[UserIdentityResponse] = []


class CandidateCVBase(BaseModel):
    title: str = Field(..., max_length=255, description="Custom title of the CV")
    summary: str | None = None
    file_path: str

class CandidateCVResponse(CandidateCVBase):
    id: int
    candidate_id: int
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)


class UserRequirement(BaseModel):
    key: str
    message: str
    severity: str
    is_blocking: bool
    resolution_path: str | None = None


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=255)


import uuid as uuid_pkg


class MinimalCVResponse(BaseModel):
    id: int
    title: str
    model_config = ConfigDict(from_attributes=True)

class MinimalJobProfileResponse(BaseModel):
    uuid: uuid_pkg.UUID
    title: str
    short_description: str | None = None
    model_config = ConfigDict(from_attributes=True)

class CandidateJobMatchResponse(BaseModel):
    cv: MinimalCVResponse
    job_profile: MinimalJobProfileResponse
    match_percentage: float

    model_config = ConfigDict(from_attributes=True)


class TelegramCodeResponse(BaseModel):
    code: str = Field(..., min_length=5, max_length=5, description="Verification code")
    expires_in: int = Field(..., description="Seconds until expiration")
    expires_at: datetime = Field(..., description="Absolute expiration datetime")

