from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RoleBase(BaseModel):
    name: str = Field(..., max_length=50, description="Unique name of the role")
    description: str | None = Field(None, description="Optional description of the role")

class RoleCreate(RoleBase):
    pass

class RoleUpdate(BaseModel):
    name: str | None = Field(None, max_length=50, description="Unique name of the role")
    description: str | None = Field(None, description="Optional description of the role")

class RoleResponse(RoleBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
