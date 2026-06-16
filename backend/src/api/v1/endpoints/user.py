from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, BackgroundTasks, Form
import os
import uuid
import shutil
import random
import string
import json
import logging
from datetime import datetime, timedelta
import httpx
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import IntegrityError
from src.db.session import get_db
from src.schemas.user import (
    UserCreate, 
    UserUpdate, 
    UserResponse, 
    UserRequirement,
    ProfileCreateUpdate,
    ProfileResponse,
    CandidateCVResponse,
    PasswordChangeRequest,
    UserDetailResponse,
    TelegramCodeResponse
)
from src.schemas.role import RoleResponse
from src.crud import user as crud_user
from src.models import Role, User, Partner
from src.models.user_identity import UserIdentity
from src.api.deps import get_current_user
from src.core.security import verify_password, hash_password
from src.models.profile import Profile
from src.models.candidate_cv import CandidateCV
from src.services.llm import process_cv_summary_background
from src.schemas.user import CandidateJobMatchResponse
from src.models.job_profile import JobProfile
from src.models.interview import Interview
from src.db.redis import get_redis_client
import numpy as np


router = APIRouter()

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user_endpoint(
    user_in: UserCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new user.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    # 1. Check if email is already registered
    db_user = crud_user.get_user_by_email(db, email=user_in.email)
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # 2. Check if the role exists
    role = db.query(Role).filter(Role.id == user_in.role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Role with id {user_in.role_id} not found"
        )
    
    # 3. Check Interviewer partner constraints
    if role.name == "Interviewer":
        if user_in.partner_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Partner is required for Interviewer role"
            )
        partner = db.query(Partner).filter(Partner.id == user_in.partner_id).first()
        if not partner:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Partner with id {user_in.partner_id} not found"
            )
        if not partner.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected partner is inactive"
            )
    else:
        user_in.partner_id = None
        
    return crud_user.create_user(db=db, user=user_in)

@router.get("/", response_model=list[UserResponse])
def read_users_endpoint(
    skip: int = 0,
    limit: int = 100,
    roles: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve users.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    role_ids = None
    if roles:
        try:
            role_ids = [int(r.strip()) for r in roles.split(",") if r.strip()]
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid roles query parameter format. Expected comma-separated integers."
            )
    if role_name == "Interviewer":
        candidate_role = db.query(Role).filter(Role.name == "Candidate").first()
        candidate_role_id = candidate_role.id if candidate_role else 3
        if not role_ids or any(rid != candidate_role_id for rid in role_ids):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Interviewers are only authorized to query Candidate users."
            )
    elif role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    return crud_user.get_users(db, skip=skip, limit=limit, role_ids=role_ids)

@router.get("/roles", response_model=list[RoleResponse])
def read_roles_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve roles, filtering out the 'Candidate' role.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    roles = db.query(Role).filter(Role.name != "Candidate").all()
    return roles


@router.get("/requirements", response_model=list[UserRequirement])
def get_user_requirements_endpoint(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get outstanding requirements / profile completion checklist for the current authenticated user.
    """
    requirements = []
    
    role_name = current_user.role.name if current_user.role else ""
    
    if role_name == "Candidate":
        # 1. Check Profile completeness:
        # User needs to have an associated Profile, birth_date must not be None, preferred_language in ["en", "es"]
        profile = current_user.profile
        profile_incomplete = (
            profile is None or 
            profile.birth_date is None or 
            profile.preferred_language not in ["en", "es"]
        )
        if profile_incomplete:
            requirements.append(
                UserRequirement(
                    key="profile_incomplete",
                    message="Please complete your profile details (birth date and preferred language).",
                    severity="warning",
                    is_blocking=False,
                    resolution_path="/candidate/wizard"
                )
            )
            
        # 2. Check Candidate CV:
        # User must have at least one CV uploaded
        if not current_user.cvs:
            requirements.append(
                UserRequirement(
                    key="cv_missing",
                    message="Please upload at least one CV document.",
                    severity="warning",
                    is_blocking=False,
                    resolution_path="/candidate/wizard"
                )
            )
            
    return requirements


@router.get("/profile", response_model=ProfileResponse)
def get_current_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get profile of the current authenticated user.
    """
    if not current_user.profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found"
        )
    return current_user.profile


@router.put("/profile", response_model=ProfileResponse)
def update_current_user_profile(
    profile_in: ProfileCreateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create or update profile of the current authenticated user.
    """    
    profile = current_user.profile
    if not profile:
        profile = Profile(user_id=current_user.id)
        db.add(profile)
        
    profile.birth_date = profile_in.birth_date
    profile.preferred_language = profile_in.preferred_language
    profile.gender = profile_in.gender
    
    if profile_in.full_name is not None:
        current_user.full_name = profile_in.full_name.strip()
    
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/cvs", response_model=list[CandidateCVResponse])
def get_current_user_cvs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get list of CVs uploaded by the current authenticated user.
    """
    return current_user.cvs


@router.post("/cv", response_model=CandidateCVResponse)
def upload_current_user_cv(
    background_tasks: BackgroundTasks,
    title: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload a new CV (PDF format only) for the current authenticated user.
    """
    # Validate title
    if not title.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CV title is required and cannot be empty."
        )

    # Enforce maximum of 2 CVs
    if len(current_user.cvs) >= 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum number of CVs (2) reached. Please delete an existing CV first."
        )

    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are allowed"
        )
        
    # Ensure media/cvs directory exists
    upload_dir = "media/cvs"
    os.makedirs(upload_dir, exist_ok=True)
    
    # Generate unique filename using UUID
    unique_filename = f"{uuid.uuid4()}.pdf"
    file_path = os.path.join(upload_dir, unique_filename)
    
    # Save the file to disk
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not save file: {str(e)}"
        )
        
    # Save to database
    db_file_path = f"/media/cvs/{unique_filename}"
    
    cv = CandidateCV(
        candidate_id=current_user.id,
        title=title.strip(),
        file_path=db_file_path,
        summary="Processing CV summary..."
    )
    db.add(cv)
    db.commit()
    db.refresh(cv)
    
    # Enqueue background task to summarize CV in English using Gemini
    background_tasks.add_task(process_cv_summary_background, cv.id, cv.file_path)
    
    return cv


@router.delete("/cv/{cv_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_current_user_cv(
    cv_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a CV uploaded by the current authenticated user.
    """    
    cv = db.query(CandidateCV).filter(
        CandidateCV.id == cv_id,
        CandidateCV.candidate_id == current_user.id
    ).first()
    if not cv:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="CV not found"
        )
        
    # Delete physically
    physical_path = cv.file_path.lstrip("/")
    if os.path.exists(physical_path):
        try:
            os.remove(physical_path)
        except Exception as e:
            print(f"Failed to delete file {physical_path}: {e}")
            
    db.delete(cv)
    db.commit()
    return


@router.put("/password", status_code=status.HTTP_200_OK)
def change_current_user_password(
    password_in: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Change the password of the current authenticated user.
    """
    
    if not current_user.password_hash or not verify_password(password_in.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect current password"
        )
        
    current_user.password_hash = hash_password(password_in.new_password)
    db.commit()
    return {"message": "Password changed successfully"}

@router.get("/matching-jobs", response_model=list[CandidateJobMatchResponse])
def get_matching_jobs(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve job profiles matching the candidate's latest CV summary using pgvector semantic search.
    If the candidate has no CV, returns an empty list.
    """
    # 1. Check if user has a CV
    if not current_user.cvs:
        return []
        
    # Get the latest uploaded CV
    latest_cv = sorted(current_user.cvs, key=lambda c: c.created_at or c.id, reverse=True)[0]
    
    # If the latest CV has no embedding yet, return empty list
    if latest_cv.embedding is None:
        return []
        
    # 2. Get list of job profile IDs where the candidate already has an interview
    existing_job_ids = (
        db.query(Interview.job_profile_id)
        .filter(Interview.candidate_id == current_user.id)
        .all()
    )
    existing_job_ids = [j[0] for j in existing_job_ids]

    # Postgres with pgvector
    distance_expr = JobProfile.embedding.cosine_distance(latest_cv.embedding)
    query = (
        db.query(JobProfile, distance_expr.label("distance"))
        .filter(JobProfile.is_active == True)
        .filter(JobProfile.embedding != None)
    )
    if existing_job_ids:
        query = query.filter(JobProfile.id.not_in(existing_job_ids))
        
    results = (
        query.order_by(distance_expr.asc())
        .limit(limit)
        .all()
    )
    
    matches = []
    for jp, dist in results:
        sim = 1.0 - dist if dist is not None else 0.0
        
        # Scale similarity from [0.62, 0.85] to [0.0, 100.0]
        min_sim = 0.62
        max_sim = 0.85
        if sim <= min_sim:
            pct = 0.0
        elif sim >= max_sim:
            pct = 100.0
        else:
            pct = ((sim - min_sim) / (max_sim - min_sim)) * 100.0
            
        matches.append({
            "cv": latest_cv,
            "job_profile": jp,
            "match_percentage": round(pct, 2)
        })
        
    return matches


@router.post("/telegram-code", response_model=TelegramCodeResponse)
async def generate_telegram_code(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Generates a 5-character alphanumeric verification code for Telegram linking.
    Saves it in Redis with a 15-minute TTL.
    """
    # 1. Authorize administrative roles only (Admin)
    role_name = current_user.role.name if current_user.role else ""
    if role_name not in ["Admin", "Interviewer","candidate"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrative accounts can link Telegram channels."
        )

    # 2. Check for an existing Telegram link in user_identities
    existing_link = db.query(UserIdentity).filter(
        UserIdentity.user_id == current_user.id,
        UserIdentity.provider == "telegram"
    ).first()
    
    if existing_link:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active Telegram account linked. Please unlink it before generating a new code."
        )

    # 3. Generate a safe 5-character alphanumeric code (excluding ambiguous characters: O, 0, I, 1)
    safe_alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    redis_client = get_redis_client()
    
    # Clean up any previously active code for this user
    user_key = f"telegram_link:user:{current_user.id}"
    async with redis_client as client:
        old_code = await client.get(user_key)
        if old_code:
            await client.delete(f"telegram_link:code:{old_code}")
            await client.delete(user_key)

    # Generate a code and ensure no collision in Redis
    code = ""
    max_retries = 10
    async with redis_client as client:
        for _ in range(max_retries):
            candidate_code = "".join(random.choice(safe_alphabet) for _ in range(5))
            code_key = f"telegram_link:code:{candidate_code}"
            exists = await client.exists(code_key)
            if not exists:
                code = candidate_code
                break
                
        if not code:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to generate a unique verification code. Please try again."
            )

        # Store code details in Redis (attempts set to 3)
        code_data = {
            "user_id": current_user.id,
            "email": current_user.email,
            "attempts": 3
        }
        
        # Save both keys with a 15-minute TTL (900 seconds)
        await client.set(f"telegram_link:code:{code}", json.dumps(code_data), ex=900)
        await client.set(user_key, code, ex=900)

    expires_in = 900
    expires_at = datetime.utcnow() + timedelta(seconds=expires_in)

    return TelegramCodeResponse(
        code=code,
        expires_in=expires_in,
        expires_at=expires_at
    )


@router.delete("/unlink/{provider}", status_code=status.HTTP_200_OK)
async def unlink_provider(
    provider: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Removes the linked identity for a specific provider (e.g. telegram) from user_identities if it exists.
    After deletion, notifies the webhook service to delete the LangGraph checkpoints
    associated with the thread_id of that identity.
    """
    existing_link = db.query(UserIdentity).filter(
        UserIdentity.user_id == current_user.id,
        UserIdentity.provider == provider.lower()
    ).first()

    if existing_link:
        # Build the thread_id before deleting
        thread_id = f"{existing_link.provider}_{existing_link.provider_user_id}"

        db.delete(existing_link)
        db.commit()

        # Notify webhook to purge LangGraph checkpoints (best-effort, non-blocking)
        webhooks_url = os.getenv("WEBHOOKS_SERVICE_URL", "http://webhooks:8000")
        internal_secret = os.getenv("INTERNAL_API_SECRET", "")
        try:
            async with httpx.AsyncClient() as client:
                response = await client.delete(
                    f"{webhooks_url}/api/v1/webhooks/internal/delete-thread",
                    json={"thread_id": thread_id},
                    headers={"X-Internal-Secret": internal_secret},
                    timeout=5.0
                )
                if response.status_code != 200:
                    logging.getLogger(__name__).error(
                        f"Webhook thread deletion failed for {thread_id}. "
                        f"Status: {response.status_code}, Response: {response.text}"
                    )
        except Exception as e:
            logging.getLogger(__name__).error(f"Error notifying webhook to delete thread {thread_id}: {e}")

    return {"success": True}


@router.delete("/identities/{identity_id}", status_code=status.HTTP_200_OK)
async def delete_user_identity(
    identity_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Removes a user identity belonging to the current authenticated user.
    After deletion, notifies the webhook service to delete the LangGraph checkpoints
    associated with the thread_id of that identity (built as {provider}_{provider_user_id}).
    """
    identity = db.query(UserIdentity).filter(
        UserIdentity.id == identity_id,
        UserIdentity.user_id == current_user.id
    ).first()

    if not identity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Identity not found or does not belong to this user."
        )

    # Build the thread_id before deleting
    thread_id = f"{identity.provider}_{identity.provider_user_id}"

    db.delete(identity)
    db.commit()

    # Notify webhook to purge LangGraph checkpoints (best-effort, non-blocking)
    webhooks_url = os.getenv("WEBHOOKS_SERVICE_URL", "http://webhooks:8000")
    internal_secret = os.getenv("INTERNAL_API_SECRET", "")
    try:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{webhooks_url}/api/v1/webhooks/internal/delete-thread",
                json={"thread_id": thread_id},
                headers={"X-Internal-Secret": internal_secret},
                timeout=5.0
            )
            if response.status_code != 200:
                logging.getLogger(__name__).error(
                    f"Webhook thread deletion failed for {thread_id}. "
                    f"Status: {response.status_code}, Response: {response.text}"
                )
    except Exception as e:
        logging.getLogger(__name__).error(f"Error notifying webhook to delete thread {thread_id}: {e}")

    return {"success": True, "deleted_thread_id": thread_id}



@router.get("/{user_id}", response_model=UserDetailResponse)
def read_user_endpoint(
    user_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get user by ID.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_user = db.query(User).options(
        joinedload(User.role),
        joinedload(User.partner),
        joinedload(User.profile),
        joinedload(User.identities)
    ).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    if role_name == "Interviewer":
        if not db_user.role or db_user.role.name != "Candidate":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Interviewers are only authorized to query Candidate users."
            )
    elif role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    return db_user



@router.put("/{user_id}", response_model=UserDetailResponse)
def update_user_endpoint(
    user_id: int, 
    user_in: UserUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update a user.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_user = db.query(User).options(
        joinedload(User.role),
        joinedload(User.partner),
        joinedload(User.profile),
        joinedload(User.identities)
    ).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    if role_name == "Interviewer":
        if not db_user.role or db_user.role.name != "Candidate":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Interviewers are only authorized to modify Candidate users."
            )
    elif role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    
    # 1. If email is being updated, check if it's already registered by another user
    if user_in.email is not None and user_in.email != db_user.email:
        email_user = crud_user.get_user_by_email(db, email=user_in.email)
        if email_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
            
    # 2. If role_id is being updated, check if the role exists
    if user_in.role_id is not None and user_in.role_id != db_user.role_id:
        role = db.query(Role).filter(Role.id == user_in.role_id).first()
        if not role:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Role with id {user_in.role_id} not found"
            )
    else:
        # Role is not being updated, retrieve current role to perform partner validations
        role = db.query(Role).filter(Role.id == db_user.role_id).first()
 
    # 3. Check Interviewer partner constraints
    if role.name == "Interviewer":
        target_partner_id = user_in.partner_id if user_in.partner_id is not None else db_user.partner_id
        if target_partner_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Partner is required for Interviewer role"
            )
        partner = db.query(Partner).filter(Partner.id == target_partner_id).first()
        if not partner:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Partner with id {target_partner_id} not found"
            )
        if not partner.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Selected partner is inactive"
            )
    else:
        # Force set partner_id to None for non-interviewers to keep DB clean
        db_user.partner_id = None
        user_in.partner_id = None
 
    # 4. Update Profile fields if provided
    if user_in.birth_date is not None or user_in.gender is not None or user_in.preferred_language is not None:
        profile = db_user.profile
        if not profile:
            profile = Profile(user_id=db_user.id)
            db.add(profile)
        if user_in.birth_date is not None:
            profile.birth_date = user_in.birth_date
        if user_in.gender is not None:
            profile.gender = user_in.gender
        if user_in.preferred_language is not None:
            profile.preferred_language = user_in.preferred_language
 
    # Extract only the user fields that were set in the request, excluding profile fields
    update_data = user_in.model_dump(exclude_unset=True)
    for field in ["birth_date", "gender", "preferred_language"]:
        update_data.pop(field, None)
    
    crud_payload = UserUpdate.model_validate(update_data)
    
    updated_user = crud_user.update_user(db=db, db_user=db_user, user=crud_payload)
    db.expire(updated_user)
    return db.query(User).options(
        joinedload(User.role),
        joinedload(User.partner),
        joinedload(User.profile),
        joinedload(User.identities)
    ).filter(User.id == updated_user.id).first()


@router.delete("/{user_id}", response_model=UserResponse)
def delete_user_endpoint(
    user_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a user.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    db_user = crud_user.get_user(db, user_id=user_id)
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    if role_name == "Interviewer":
        if not db_user.role or db_user.role.name != "Candidate":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Interviewers are only authorized to delete Candidate users."
            )
    elif role_name != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to access this resource"
        )
    
    try:
        return crud_user.delete_user(db=db, user_id=user_id)
    except IntegrityError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete user. It is referenced by other records."
        )


