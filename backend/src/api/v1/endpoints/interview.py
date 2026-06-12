import logging
import os
import uuid
import asyncio
from datetime import datetime, timedelta
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect, BackgroundTasks
from sqlalchemy.orm import Session, joinedload
from uuid import UUID as PyUUID
from src.db.session import get_db
from src.schemas.interview import InterviewCreate, InterviewUpdate, InterviewResponse, InterviewDetailResponse, InterviewListResponse
from src.schemas.enums import InterviewStatus
from src.crud import interview as crud_interview
from src.models import Role, User, JobProfile, Interview, InterviewMessage, CandidateCV
from src.services.interviewer import AIInterviewerPipeline
from src.services.llm import screen_cv_for_job, evaluate_completed_interview
from src.api.deps import get_current_user
from src.schemas.interview_feedback import InterviewFeedbackCreate, InterviewFeedbackResponse, InterviewFeedbackDetailResponse
from src.crud import interview_feedback as crud_interview_feedback
from src.schemas.interview_message import InterviewMessageListResponse

logger = logging.getLogger(__name__)

router = APIRouter()

class InterviewCreateRequest(BaseModel):
    job_profile_id: int
    candidate_id: int | None = None
    candidate_email: str | None = None
    candidate_full_name: str | None = None
    scheduled_at: datetime | None = None
    candidate_cv_id: int | None = None

@router.post("/", response_model=InterviewResponse, status_code=status.HTTP_201_CREATED)
def create_interview_endpoint(
    payload: InterviewCreateRequest, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new interview.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    # 1. Resolve candidate
    candidate_id = payload.candidate_id
    if not candidate_id and payload.candidate_email:
        # Check if candidate email exists
        candidate = db.query(User).filter(User.email == payload.candidate_email).first()
        if not candidate:
            role = db.query(Role).filter(Role.name == "Candidate").first()
            candidate = User(
                email=payload.candidate_email,
                full_name=payload.candidate_full_name or "Candidato",
                role_id=role.id if role else 3,  # Fallback to role_id=3 if role not found
                is_active=True
            )
            db.add(candidate)
            db.commit()
            db.refresh(candidate)
        candidate_id = candidate.id

    if not candidate_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either candidate_id or candidate_email must be provided"
        )

    # Validate candidate exists
    candidate = db.query(User).filter(User.id == candidate_id).first()
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Candidate with id {candidate_id} not found"
        )

    # Check if candidate is already registered for this job profile
    existing_interview = db.query(Interview).filter(
        Interview.candidate_id == candidate_id,
        Interview.job_profile_id == payload.job_profile_id
    ).first()
    if existing_interview:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Candidate is already registered for this job profile"
        )

    # Validate candidate CV if candidate_cv_id is provided
    if payload.candidate_cv_id is not None:
        cv = db.query(CandidateCV).filter(
            CandidateCV.id == payload.candidate_cv_id,
            CandidateCV.candidate_id == candidate_id
        ).first()
        if not cv:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Candidate CV with id {payload.candidate_cv_id} not found or does not belong to the candidate."
            )

    # 2. Validate job profile exists
    job_profile = db.query(JobProfile).filter(JobProfile.id == payload.job_profile_id).first()
    if not job_profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Job Profile with id {payload.job_profile_id} not found"
        )

    if role_name == "Interviewer":
        if job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to create interviews for this partner's job profiles"
            )

    # 3. CV Screening: evaluate if the candidate's CV matches the job profile
    screening_status = None  # None = default pending
    rejection_reason = None
    cv_screening_feedback = None

    if payload.candidate_cv_id is not None and cv and cv.file_path:
        try:
            physical_path = cv.file_path.lstrip("/")
            if os.path.exists(physical_path):
                with open(physical_path, "rb") as f:
                    pdf_bytes = f.read()
                result = screen_cv_for_job(
                    pdf_bytes=pdf_bytes,
                    job_title=job_profile.title,
                    job_description=job_profile.description
                )
                cv_screening_feedback = result.reason
                if not result.is_suitable:
                    screening_status = InterviewStatus.REJECTED
                    rejection_reason = result.reason
                    logger.info(
                        f"CV screening REJECTED candidate {candidate_id} "
                        f"for job profile {payload.job_profile_id}: {result.reason}"
                    )
                else:
                    logger.info(
                        f"CV screening APPROVED candidate {candidate_id} "
                        f"for job profile {payload.job_profile_id}: {result.reason}"
                    )
            else:
                logger.warning(f"CV file not found at {physical_path}. Skipping screening.")
        except Exception as e:
            logger.exception(f"CV screening failed for candidate {candidate_id}: {e}")
            screening_status = InterviewStatus.SCREENING_ERROR
            rejection_reason = f"Screening process failed: {str(e)}"
            cv_screening_feedback = f"Screening process failed: {str(e)}"

    # 4. Create interview with screening result
    scheduled_val = payload.scheduled_at
    if scheduled_val is None:
        now = datetime.utcnow()
        default_scheduled = now + timedelta(days=3)
        if job_profile.end_at is not None:
            end_at_naive = job_profile.end_at.replace(tzinfo=None) if job_profile.end_at.tzinfo else job_profile.end_at
            scheduled_val = min(default_scheduled, end_at_naive)
        else:
            scheduled_val = default_scheduled
    elif scheduled_val.tzinfo is not None:
        scheduled_val = scheduled_val.replace(tzinfo=None)

    interview_in = InterviewCreate(
        candidate_id=candidate_id,
        job_profile_id=payload.job_profile_id,
        scheduled_at=scheduled_val,
        candidate_cv_id=payload.candidate_cv_id,
        created_by=None,
        status=screening_status,
        rejection_reason=rejection_reason,
        cv_screening_feedback=cv_screening_feedback,
    )

    return crud_interview.create_interview(db=db, interview=interview_in)

@router.get("/", response_model=InterviewListResponse)
def read_interviews_endpoint(
    offset: int = 0,
    limit: int = 100,
    status: str | None = None,
    candidate_email: str | None = None,
    job_profile_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve interviews, optionally filtering by status, candidate email, and job profile.
    Includes candidate and job profile details using eager joinedload.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        if not candidate_email or candidate_email.lower() != current_user.email.lower():
            raise HTTPException(
                status_code=403,
                detail="Candidates can only retrieve their own interviews"
            )
        candidate_email = current_user.email

    query = db.query(Interview).options(
        joinedload(Interview.candidate),
        joinedload(Interview.job_profile).joinedload(JobProfile.partner)
    )
    
    if role_name == "Interviewer":
        if not current_user.partner_id:
            return {
                "total": 0,
                "limit": limit,
                "offset": offset,
                "items": []
            }
        query = query.join(Interview.job_profile).filter(JobProfile.partner_id == current_user.partner_id)

    if status:
        query = query.filter(Interview.status == status)
    if job_profile_id is not None:
        query = query.filter(Interview.job_profile_id == job_profile_id)
    if candidate_email:
        query = query.join(Interview.candidate).filter(User.email.ilike(f"%{candidate_email}%"))
        
    total = query.count()
    items = query.order_by(Interview.created_at.desc(), Interview.id.desc()).offset(offset).limit(limit).all()
    
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": items
    }

@router.get("/latest/active", response_model=InterviewResponse)
def get_latest_active_interview_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get the latest active interview.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )
    db_interview = db.query(Interview).filter(Interview.status == "active").order_by(Interview.id.desc()).first()
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active interview found"
        )
    return db_interview

@router.get("/{interview_id}/messages", response_model=InterviewMessageListResponse)
def read_interview_messages_endpoint(
    interview_id: int,
    offset: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve message history for a specific interview, ordered by id desc (newest first).
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    interview = db.query(Interview).options(joinedload(Interview.job_profile)).filter(Interview.id == interview_id).first()
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interview with id {interview_id} not found"
        )

    if role_name == "Interviewer":
        if interview.job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied for this partner's interview"
            )
        
    query = db.query(InterviewMessage).filter(InterviewMessage.interview_id == interview_id)
    total = query.count()
    items = query.order_by(InterviewMessage.id.desc()).offset(offset).limit(limit).all()
    
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": items
    }

# ==============================================================================
# Public Candidate-Facing Endpoints
# ==============================================================================

@router.get("/by-uuid/{interview_uuid}", response_model=InterviewDetailResponse)
def get_interview_by_uuid_endpoint(interview_uuid: PyUUID, db: Session = Depends(get_db)):
    """
    Get interview by UUID, including candidate and job profile details.
    Used by the candidate-facing interview page to validate access before rendering.
    """
    db_interview = (
        db.query(Interview)
        .options(
            joinedload(Interview.candidate),
            joinedload(Interview.job_profile).joinedload(JobProfile.partner),
            joinedload(Interview.candidate_cv)
        )
        .filter(Interview.uuid == interview_uuid)
        .first()
    )
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )
    return db_interview

@router.post("/by-uuid/{interview_uuid}/start", response_model=InterviewResponse)
def start_interview_by_uuid_endpoint(interview_uuid: PyUUID, db: Session = Depends(get_db)):
    """
    Start an interview by changing its status to active and registering started_at.
    """
    db_interview = db.query(Interview).filter(Interview.uuid == interview_uuid).first()
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )
    if db_interview.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interview is already completed"
        )
    
    db_interview.status = "active"
    if not db_interview.started_at:
        db_interview.started_at = datetime.utcnow()
    db.commit()
    db.refresh(db_interview)
    return db_interview

@router.get("/{interview_id}", response_model=InterviewDetailResponse)
def read_interview_endpoint(
    interview_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get interview by ID.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    db_interview = (
        db.query(Interview)
        .options(
            joinedload(Interview.candidate),
            joinedload(Interview.job_profile).joinedload(JobProfile.partner),
            joinedload(Interview.candidate_cv)
        )
        .filter(Interview.id == interview_id)
        .first()
    )
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    if role_name == "Interviewer":
        if db_interview.job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied for this partner's interview"
            )

    return db_interview

@router.put("/{interview_id}", response_model=InterviewResponse)
def update_interview_endpoint(
    interview_id: int, 
    interview_in: InterviewUpdate, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update an interview.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    db_interview = crud_interview.get_interview(db, interview_id=interview_id)
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    if role_name == "Interviewer":
        if db_interview.job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied for this partner's interview"
            )
        if interview_in.job_profile_id is not None and interview_in.job_profile_id != db_interview.job_profile_id:
            new_job_profile = db.query(JobProfile).filter(JobProfile.id == interview_in.job_profile_id).first()
            if new_job_profile and new_job_profile.partner_id != current_user.partner_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Cannot assign interview to a job profile of a different partner"
                )

    # 1. If candidate_id is being updated, check existence
    if interview_in.candidate_id is not None and interview_in.candidate_id != db_interview.candidate_id:
        candidate = db.query(User).filter(User.id == interview_in.candidate_id).first()
        if not candidate:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Candidate with id {interview_in.candidate_id} not found"
            )

    # 2. If job_profile_id is being updated, check existence
    if interview_in.job_profile_id is not None and interview_in.job_profile_id != db_interview.job_profile_id:
        job_profile = db.query(JobProfile).filter(JobProfile.id == interview_in.job_profile_id).first()
        if not job_profile:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Job Profile with id {interview_in.job_profile_id} not found"
            )

    # 3. If created_by is being updated, check existence
    if interview_in.created_by is not None and interview_in.created_by != db_interview.created_by:
        creator = db.query(User).filter(User.id == interview_in.created_by).first()
        if not creator:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Creator user with id {interview_in.created_by} not found"
            )

    # Check status change to completed
    status_changed_to_completed = (
        interview_in.status is not None 
        and interview_in.status.value == "completed" 
        and db_interview.status != "completed"
    )

    updated_interview = crud_interview.update_interview(db=db, db_interview=db_interview, interview=interview_in)

    if status_changed_to_completed:
        background_tasks.add_task(evaluate_completed_interview, updated_interview.id)

    return updated_interview

@router.delete("/{interview_id}", response_model=InterviewResponse)
def delete_interview_endpoint(
    interview_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete an interview.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    db_interview = crud_interview.get_interview(db, interview_id=interview_id)
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    if role_name == "Interviewer":
        if db_interview.job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied for this partner's interview"
            )
    # Check if the interview has messages
    if len(db_interview.messages) > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se puede eliminar la entrevista porque ya tiene mensajes asociados."
        )
    return crud_interview.delete_interview(db=db, interview_id=interview_id)

@router.post("/{interview_uuid}/clear_messages")
def clear_interview_messages_endpoint(
    interview_uuid: PyUUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Clear all messages/logs for the given interview (development/testing helper).
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )
    db_interview = db.query(Interview).filter(Interview.uuid == interview_uuid).first()
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )
    # Delete messages
    db.query(InterviewMessage).filter(InterviewMessage.interview_id == db_interview.id).delete()
    db.commit()
    return {"status": "success", "message": f"Cleared messages for interview {interview_uuid}"}

@router.post("/{interview_id}/feedback", response_model=InterviewFeedbackResponse)
def create_interview_feedback_endpoint(
    interview_id: int,
    feedback_in: InterviewFeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new feedback rating and comment for the given interview.
    Rules:
    - Candidate: only if current_user.id == interview.candidate_id
    - Interviewer: only if current_user.partner_id == interview.job_profile.partner_id
    - Admin: allowed for all
    - Only one feedback per user per interview
    """
    # 1. Fetch interview
    db_interview = (
        db.query(Interview)
        .options(joinedload(Interview.job_profile))
        .filter(Interview.id == interview_id)
        .first()
    )
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    # 2. Access control check
    role_name = current_user.role.name
    if role_name == "Candidate":
        if current_user.id != db_interview.candidate_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Candidates can only submit feedback for their own interviews."
            )
    elif role_name == "Interviewer":
        if not db_interview.job_profile or current_user.partner_id != db_interview.job_profile.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Interviewers can only submit feedback for interviews within their own partner organization."
            )
    elif role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to submit feedback."
        )

    # 3. Check duplicate feedback
    existing = crud_interview_feedback.get_feedback_by_user_and_interview(
        db=db, 
        interview_id=interview_id, 
        user_id=current_user.id
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already submitted feedback for this interview."
        )

    return crud_interview_feedback.create_feedback(
        db=db,
        feedback_in=feedback_in,
        interview_id=interview_id,
        user_id=current_user.id
    )

@router.get("/{interview_id}/feedback", response_model=list[InterviewFeedbackDetailResponse])
def get_interview_feedbacks_endpoint(
    interview_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve all feedback entries for the given interview.
    Rules:
    - Candidate: can only retrieve their own feedback entry
    - Interviewer: can view all feedbacks but only if current_user.partner_id == interview.job_profile.partner_id
    - Admin: allowed for all
    """
    # 1. Fetch interview
    db_interview = (
        db.query(Interview)
        .options(joinedload(Interview.job_profile))
        .filter(Interview.id == interview_id)
        .first()
    )
    if not db_interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    # 2. Access control check
    role_name = current_user.role.name
    if role_name == "Candidate":
        # Candidate can only see their own feedback
        if current_user.id != db_interview.candidate_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Candidates can only view their own feedback for this interview."
            )
        # Fetch only this candidate's feedback
        feedback = crud_interview_feedback.get_feedback_by_user_and_interview(
            db=db, 
            interview_id=interview_id, 
            user_id=current_user.id
        )
        if feedback:
            feedback.user = current_user
            return [feedback]
        return []

    elif role_name == "Interviewer":
        if not db_interview.job_profile or current_user.partner_id != db_interview.job_profile.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Interviewers can only view feedback for interviews within their own partner organization."
            )
        return crud_interview_feedback.get_feedbacks_by_interview(db=db, interview_id=interview_id)

    elif role_name == "Admin":
        return crud_interview_feedback.get_feedbacks_by_interview(db=db, interview_id=interview_id)

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to view feedback."
        )

@router.websocket("/ws/{interview_uuid}")
async def websocket_endpoint(
    websocket: WebSocket,
    interview_uuid: PyUUID,
    mime_type: str = "audio/webm",
    db: Session = Depends(get_db)
):
    """
    WebSocket endpoint for real-time audio chunk streaming.
    Appends binary audio data to disk in real-time. Upon "DONE", transcribes the audio,
    gets LLM response in text streaming, and streams synthesized speech via edge-tts.
    """
    # 1. Retrieve the interview by UUID, including candidate and job profile relations in a single LEFT JOIN query
    db_interview = (
        db.query(Interview)
        .options(
            joinedload(Interview.candidate),
            joinedload(Interview.job_profile),
            joinedload(Interview.candidate_cv)
        )
        .filter(Interview.uuid == interview_uuid)
        .first()
    )
    if not db_interview:
        await websocket.accept()
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Interview not found")
        return

    # 2. Confirm the interview status is 'active'
    if db_interview.status != "active":
        await websocket.accept()
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Interview is not active")
        return

    pipeline = AIInterviewerPipeline(db_interview, db=db)
    await websocket.accept()
    logger.info(f"WebSocket connection accepted for interview {interview_uuid} (Optimized STT->LLM->TTS)")

    current_human_filepath = None
    human_audio_buffer = bytearray()
    msg_uuid = None
    waiting_for_human = False

    try:
        while True:
            # Wait for any message
            message = await websocket.receive()
            
            # Check for disconnect message
            if message.get("type") == "websocket.disconnect":
                raise WebSocketDisconnect(message.get("code", 1000))
                
            # Check if binary data (audio recording chunk)
            if "bytes" in message and message["bytes"] is not None:
                if not waiting_for_human:
                    logger.warning("Received binary chunk while not expecting human input. Ignoring.")
                    continue
                if not msg_uuid:
                    msg_uuid = str(uuid.uuid4())
                    human_audio_buffer.clear()
                    logger.info("New recording turn started. Cleared human_audio_buffer in memory.")
                human_audio_buffer.extend(message["bytes"])
                
            # Check if text data
            elif "text" in message and message["text"] is not None:
                text_content = message["text"].strip()

                if text_content == "START":
                    try:
                        msg_uuid = str(uuid.uuid4())
                        is_end = False
                        async for ws_message in pipeline.handle_start(msg_uuid):
                            await websocket.send_json(ws_message)
                            if ws_message.get("type") == "end":
                                is_end = True
                        
                        if is_end:
                            logger.info(f"Interview {interview_uuid} ended via handle_start [end] flag. Closing WebSocket.")
                            db_interview.status = "completed"
                            db_interview.completed_at = datetime.utcnow()
                            db.commit()
                            
                            # Trigger background evaluation task
                            asyncio.create_task(
                                asyncio.to_thread(evaluate_completed_interview, db_interview.id)
                            )
                            await websocket.close()
                            return
                        
                        waiting_for_human = True
                        msg_uuid = None
                        human_audio_buffer.clear()
                    except Exception as e:
                        logger.exception("Failed to handle START")
                        await websocket.send_json({
                            "type": "error",
                            "message": f"Error al iniciar la entrevista: {str(e)}"
                        })
                        msg_uuid = None
                        human_audio_buffer.clear()
                    continue

                elif text_content == "DONE":
                    waiting_for_human = False
                    
                    audio_bytes = bytes(human_audio_buffer)
                    if not audio_bytes:
                        await websocket.send_json({
                            "type": "error",
                            "message": "Audio buffer is empty"
                        })
                        continue

                    try:
                        is_end = False
                        async for ws_message in pipeline.handle_done(audio_bytes, mime_type, msg_uuid):
                            await websocket.send_json(ws_message)
                            if ws_message.get("type") == "end":
                                is_end = True
                        
                        if is_end:
                            logger.info(f"Interview {interview_uuid} ended via handle_done [end] flag. Closing WebSocket.")
                            db_interview.status = "completed"
                            db_interview.completed_at = datetime.utcnow()
                            db.commit()
                            
                            # Trigger background evaluation task
                            asyncio.create_task(
                                asyncio.to_thread(evaluate_completed_interview, db_interview.id)
                            )
                            await websocket.close()
                            return
                        
                        waiting_for_human = True
                    except Exception as e:
                        logger.exception("Failed to process transcription and generate streaming response")
                        await websocket.send_json({
                            "type": "error",
                            "message": f"Processing failed: {str(e)}"
                        })
                    
                    # Reset variables for next turn
                    human_audio_buffer.clear()
                    msg_uuid = None
                    
    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for interview {interview_uuid}")
    except Exception as e:
        logger.exception(f"Unexpected error in WebSocket session for interview {interview_uuid}")



