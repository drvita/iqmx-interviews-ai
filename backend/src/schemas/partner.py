from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PartnerBase(BaseModel):
    name: str = Field(..., max_length=255, description="Unique name of the partner/company")
    is_active: bool = Field(True, description="Whether the partner is active")

class PartnerCreate(PartnerBase):
    pass

class PartnerUpdate(BaseModel):
    name: str | None = Field(None, max_length=255, description="Unique name of the partner/company")
    is_active: bool | None = Field(None, description="Whether the partner is active")

class PartnerResponse(PartnerBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
