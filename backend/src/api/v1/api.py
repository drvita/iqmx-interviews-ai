from fastapi import APIRouter

from src.api.v1.endpoints import auth, health, internal, interview, job_profile, partner, user

api_router = APIRouter()
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(user.router, prefix="/user", tags=["users"])
api_router.include_router(partner.router, prefix="/partners", tags=["partners"])
api_router.include_router(interview.router, prefix="/interviews", tags=["interviews"])
api_router.include_router(job_profile.router, prefix="/job-profiles", tags=["job-profiles"])
api_router.include_router(internal.router, prefix="/v1/internal", tags=["internal"])


