from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(..., description="Email address of the user")
    password: str = Field(..., min_length=6, description="Plain text password of the user")

class Token(BaseModel):
    access_token: str = Field(..., description="The generated JWT access token")
    token_type: str = Field("bearer", description="The token type, typically bearer")

class TokenData(BaseModel):
    user_id: int | None = None
    role: str | None = None
