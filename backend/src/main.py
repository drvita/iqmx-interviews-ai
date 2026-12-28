import logging
import mimetypes
import os

import sentry_sdk
from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import src.models
from src.api.deps import get_current_user
from src.api.v1.api import api_router
from src.core.config import settings
from src.db.session import check_connection, get_db
from src.models.candidate_cv import CandidateCV
from src.models.interview import Interview
from src.models.interview_message import InterviewMessage
from src.models.job_profile import JobProfile
from src.models.user import User
from src.services.storage import get_storage_service

if settings.SENTRY_DSN and settings.APP_ENV == "production":
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.APP_ENV,
        send_default_pii=True,
        traces_sample_rate=1.0,
    )

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)

logger = logging.getLogger(__name__)

# Ensure media directory exists
os.makedirs("media/audios", exist_ok=True)

app = FastAPI(title="AI Agent Interviewer API")

# Add CORS Middleware with restricted origins from settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Secure serving of media files (CVs and voice recordings)
@app.get("/media/{folder}/{filename}")
def serve_media_file(
    folder: str,
    filename: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Securely serves media files (CVs and voice recordings).
    - Admins: full access to all files.
    - Interviewers (Recruiters): can only access files associated with their partner's job profiles.
    - Candidates: can only access their own CVs or their own interview recordings.
    """
    file_path = f"/media/{folder}/{filename}"
    role_name = current_user.role.name
    
    # 1. Access control validation
    if role_name == "Candidate":
        if folder == "cvs":
            # Check if this CV belongs to the candidate
            cv = db.query(CandidateCV).filter(
                CandidateCV.candidate_id == current_user.id,
                CandidateCV.file_path == file_path
            ).first()
            if not cv:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: You do not own this CV."
                )
        elif folder == "audios":
            # Check if this audio belongs to an interview where the user is the candidate
            message = db.query(InterviewMessage).join(Interview).filter(
                Interview.candidate_id == current_user.id,
                InterviewMessage.audio_url == file_path
            ).first()
            if not message:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: You do not have permission to access this audio recording."
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Invalid file category."
            )
            
    elif role_name == "Interviewer":
        if folder == "cvs":
            # Check if there is an interview linking this CV to a job profile of the interviewer's partner
            accessible = db.query(Interview).join(CandidateCV).join(JobProfile).filter(
                CandidateCV.file_path == file_path,
                JobProfile.partner_id == current_user.partner_id
            ).first()
            if not accessible:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: This CV is not linked to any of your partner's active interviews."
                )
        elif folder == "audios":
            # Check if there is an interview message with this audio file in an interview for a job profile of the interviewer's partner
            accessible = db.query(InterviewMessage).join(Interview).join(JobProfile).filter(
                InterviewMessage.audio_url == file_path,
                JobProfile.partner_id == current_user.partner_id
            ).first()
            if not accessible:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied: This audio recording is not associated with your partner's interviews."
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: Invalid file category."
            )
            
    elif role_name == "Admin":
        # Admins have unrestricted access to all media files
        pass
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Unrecognized role."
        )

    # 2. Retrieve file content
    storage_service = get_storage_service()
    try:
        content = storage_service.read_file(file_path)
    except Exception as e:
        logger.error(f"Error reading media file {file_path}: {e}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found."
        )
        
    # 3. Guess Content-Type
    content_type, _ = mimetypes.guess_type(filename)
    if not content_type:
        content_type = "application/octet-stream"
        
    return Response(content=content, media_type=content_type)

# Register routes
app.include_router(api_router, prefix="/api")

@app.on_event("startup")
def startup_event():
    """
    Startup tasks: validate security settings and verify database connection.
    """
    logger.info("Initializing API startup checks...")
    # 1. Validate environment configuration/secrets
    try:
        settings.validate()
        logger.info("Configuration validation successful.")
    except ValueError as e:
        logger.error(f"Critical Configuration Error: {e}")
        # In production, raise exception to halt startup
        if settings.APP_ENV == "production":
            raise e
            
    # 2. Check Database Connection
    if check_connection():
        logger.info("Database connection verified successfully.")
    else:
        logger.warning("Database connection check failed during startup.")

@app.get("/")
async def root():
    """
    Root endpoint serving as a health check.
    """
    return {"status": "run"}
