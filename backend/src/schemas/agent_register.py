from pydantic import BaseModel, Field


class AgentRegisterRequest(BaseModel):
    full_name: str = Field(..., description="Full name of the user")
    email: str = Field(..., description="Contact email address")
    phone: str = Field(..., description="Contact phone number")
    role: str = Field(..., description="Role to register, e.g. candidate or interviewer")
    provider: str = Field(..., description="Channel provider, e.g. telegram, whatsapp")
    provider_user_id: str = Field(..., description="User ID in the provider platform")
    company_name: str | None = Field(None, description="Company name, required for interviewer")
