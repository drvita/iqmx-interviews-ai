import math
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload, selectinload
from src.api.deps import get_current_user
from src.crud import job_profile as crud_job_profile
from src.db.session import get_db
from src.models.job_profile import JobProfile
from src.models.partner import Partner
from src.models.user import User
from src.schemas.job_profile import (
    JobProfileCreate,
    JobProfileListResponse,
    JobProfileResponse,
    JobProfileUpdate,
    PublicJobProfileListResponse,
    PublicJobProfileResponse,
)
from src.services.llm import process_job_profile_embedding_background

router = APIRouter()

@router.post("/", response_model=JobProfileResponse, status_code=status.HTTP_201_CREATED)
def create_job_profile_endpoint(
    job_profile_in: JobProfileCreate, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new job profile.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )
        
    if role_name == "Admin":
        if job_profile_in.partner_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="partner_id is required for Admin role"
            )
    elif role_name == "Interviewer":
        if not current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Interviewer does not have an associated partner"
            )
        if job_profile_in.partner_id is not None and job_profile_in.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot create a job profile for another partner"
            )
        job_profile_in.partner_id = current_user.partner_id
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Role not authorized to create a job profile"
        )

    # Validate creator exists if provided
    if job_profile_in.created_by is not None:
        creator = db.query(User).filter(User.id == job_profile_in.created_by).first()
        if not creator:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"User with id {job_profile_in.created_by} not found"
            )

    # Validate partner exists
    partner = db.query(Partner).filter(Partner.id == job_profile_in.partner_id).first()
    if not partner:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Partner with id {job_profile_in.partner_id} not found"
        )
            
    db_job_profile = crud_job_profile.create_job_profile(db=db, job_profile=job_profile_in)
    background_tasks.add_task(process_job_profile_embedding_background, db_job_profile.id)
    return db_job_profile

@router.get("/", response_model=JobProfileListResponse)
def read_job_profiles_endpoint(
    offset: int = 0,
    limit: int = 100,
    is_active: bool | None = None,
    include_inactive: bool = False,
    q: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieve job profiles, optionally filtering by active status and search query.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    query = db.query(JobProfile).options(joinedload(JobProfile.partner))
    
    if role_name == "Interviewer":
        if not current_user.partner_id:
            return {
                "total": 0,
                "limit": limit,
                "offset": offset,
                "items": []
            }
        query = query.filter(JobProfile.partner_id == current_user.partner_id)

    if is_active is not None:
        query = query.filter(JobProfile.is_active == is_active)
    elif not include_inactive:
        query = query.filter(JobProfile.is_active == True)
    if q:
        search_filter = f"%{q}%"
        query = query.outerjoin(JobProfile.partner).filter(
            (JobProfile.title.ilike(search_filter)) |
            (JobProfile.description.ilike(search_filter)) |
            (JobProfile.short_description.ilike(search_filter)) |
            (Partner.name.ilike(search_filter))
        )
    total = query.count()
    items = query.order_by(JobProfile.created_at.desc(), JobProfile.id.desc()).offset(offset).limit(limit).all()
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": items
    }

@router.get("/public/", response_model=PublicJobProfileListResponse)
def read_public_job_profiles_endpoint(
    offset: int = 0,
    limit: int = 100,
    q: str | None = None,
    db: Session = Depends(get_db)
):
    """
    Retrieve active job profiles sorted by scoring algorithm (freshness, urgency, popularity, coverage).
    """
    now = datetime.utcnow()
    # Query all active job profiles matching the query
    query = db.query(JobProfile).filter(JobProfile.is_active == True)
    if q:
        search_filter = f"%{q}%"
        query = query.outerjoin(JobProfile.partner).filter(
            (JobProfile.title.ilike(search_filter)) |
            (JobProfile.description.ilike(search_filter)) |
            (JobProfile.short_description.ilike(search_filter)) |
            (Partner.name.ilike(search_filter))
        )
    
    # Eagerly load the interviews relationship to calculate popularity/coverage
    query = query.options(selectinload(JobProfile.interviews))
    all_profiles = query.all()

    # Helper to clean datetimes to naive UTC for safe comparison
    def clean_dt(dt: datetime | None) -> datetime | None:
        if dt is None:
            return None
        if dt.tzinfo is not None:
            return dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt

    # Filter out expired job profiles (where end_at is in the past)
    active_profiles = []
    for jp in all_profiles:
        end_at_clean = clean_dt(jp.end_at)
        if end_at_clean is not None and end_at_clean < now:
            continue
        active_profiles.append(jp)

    # Determine max interview count among active profiles to normalize popularity
    max_interviews = 0
    for jp in active_profiles:
        count = len(jp.interviews)
        if count > max_interviews:
            max_interviews = count

    # Score each profile using the composite scoring algorithm
    scored_profiles = []
    for jp in active_profiles:
        # 1. Novedad (Freshness): exponential decay based on days since starting
        base_date = clean_dt(jp.start_at) if jp.start_at else clean_dt(jp.created_at)
        if base_date is None:
            base_date = now
        age_days = max(0.0, (now - base_date).total_seconds() / 86400.0)
        s_novedad = math.exp(-0.15 * age_days)

        # 2. Urgencia (Urgency): how close to the end_at deadline
        s_urgencia = 0.0
        end_at_clean = clean_dt(jp.end_at)
        if end_at_clean is not None:
            total_duration_days = (end_at_clean - base_date).total_seconds() / 86400.0
            days_remaining = (end_at_clean - now).total_seconds() / 86400.0
            if total_duration_days > 0:
                s_urgencia = 1.0 - min(1.0, max(0.0, days_remaining / total_duration_days))

        # 3. Popularidad (Popularity): normalized count of interview requests
        interviews_count = len(jp.interviews)
        s_popularidad = 0.0
        if max_interviews > 0:
            s_popularidad = interviews_count / max_interviews

        # 4. Bono de Cobertura (Coverage): bonus if zero candidates registered
        b_cobertura = 0.25 if interviews_count == 0 else 0.0

        # Calculate final composite score
        score = (0.4 * s_novedad) + (0.3 * s_urgencia) + (0.3 * s_popularidad) + b_cobertura
        scored_profiles.append((jp, score))

        # Determine dynamic tag/badge based on metrics
        tag_value = None
        if end_at_clean is not None:
            days_remaining = (end_at_clean - now).total_seconds() / 86400.0
            if days_remaining < 3.0:
                tag_value = "ending_soon"
        
        if tag_value is None and interviews_count >= 3:
            tag_value = "hot"
            
        if tag_value is None and age_days < 3.0:
            tag_value = "new"
            
        jp.tag = tag_value

    # Sort profiles by score descending, then by created_at timestamp descending
    scored_profiles.sort(
        key=lambda x: (
            x[1],
            clean_dt(x[0].created_at).timestamp() if clean_dt(x[0].created_at) else 0.0
        ),
        reverse=True
    )

    total = len(active_profiles)
    paginated_pairs = scored_profiles[offset : offset + limit]
    items = [pair[0] for pair in paginated_pairs]

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": items
    }

@router.get("/public/{job_profile_uuid}", response_model=PublicJobProfileResponse)
def read_public_job_profile_endpoint(
    job_profile_uuid: str,
    db: Session = Depends(get_db)
):
    """
    Retrieve a single active job profile for the public job board by UUID.
    """
    try:
        uuid_val = uuid.UUID(job_profile_uuid)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found or inactive"
        )

    db_job_profile = db.query(JobProfile).filter(
        JobProfile.uuid == uuid_val,
        JobProfile.is_active == True
    ).first()
    
    if not db_job_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found or inactive"
        )
    return db_job_profile

@router.get("/by-uuid/{job_profile_uuid}", response_model=JobProfileResponse)
def read_job_profile_by_uuid_endpoint(
    job_profile_uuid: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get job profile by UUID.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    try:
        uuid_val = uuid.UUID(job_profile_uuid)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found"
        )

    db_job_profile = db.query(JobProfile).options(joinedload(JobProfile.partner)).filter(
        JobProfile.uuid == uuid_val
    ).first()
    
    if not db_job_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found"
        )

    if role_name == "Interviewer":
        if db_job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied for this partner's job profile"
            )

    return db_job_profile

@router.get("/{job_profile_id}", response_model=JobProfileResponse)
def read_job_profile_endpoint(
    job_profile_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get job profile by ID.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    db_job_profile = db.query(JobProfile).options(joinedload(JobProfile.partner)).filter(JobProfile.id == job_profile_id).first()
    if not db_job_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found"
        )

    if role_name == "Interviewer":
        if db_job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied for this partner's job profile"
            )

    return db_job_profile

@router.put("/{job_profile_id}", response_model=JobProfileResponse)
def update_job_profile_endpoint(
    job_profile_id: int,
    job_profile_in: JobProfileUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update an existing job profile.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    db_job_profile = crud_job_profile.get_job_profile(db, job_profile_id=job_profile_id)
    if not db_job_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found"
        )

    if role_name == "Interviewer":
        if db_job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this partner's job profile"
            )
        if job_profile_in.partner_id is not None and job_profile_in.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot assign job profile to a different partner"
            )

    # Validate creator exists if it's being updated
    if job_profile_in.created_by is not None and job_profile_in.created_by != db_job_profile.created_by:
        creator = db.query(User).filter(User.id == job_profile_in.created_by).first()
        if not creator:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"User with id {job_profile_in.created_by} not found"
            )

    # Validate partner exists if it's being updated
    if job_profile_in.partner_id is not None and job_profile_in.partner_id != db_job_profile.partner_id:
        partner = db.query(Partner).filter(Partner.id == job_profile_in.partner_id).first()
        if not partner:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Partner with id {job_profile_in.partner_id} not found"
            )

    update_data = job_profile_in.model_dump(exclude_unset=True)
    title_changed = "title" in update_data and update_data["title"] != db_job_profile.title
    desc_changed = "description" in update_data and update_data["description"] != db_job_profile.description
    needs_reembedding = title_changed or desc_changed

    updated_profile = crud_job_profile.update_job_profile(
        db=db,
        db_job_profile=db_job_profile,
        job_profile=job_profile_in,
    )
    if needs_reembedding:
        background_tasks.add_task(process_job_profile_embedding_background, updated_profile.id)
    # Eagerly load the partner relation for the response representation
    db.refresh(updated_profile)
    return db.query(JobProfile).options(joinedload(JobProfile.partner)).filter(JobProfile.id == updated_profile.id).first()

@router.delete("/{job_profile_id}", response_model=JobProfileResponse)
def deactivate_job_profile_endpoint(
    job_profile_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Deactivate (soft delete) or hard delete a job profile based on whether it has interviews.
    """
    role_name = current_user.role.name if current_user.role else "Candidate"
    if role_name == "Candidate":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Candidates do not have access to this resource"
        )

    db_job_profile = crud_job_profile.get_job_profile(db, job_profile_id=job_profile_id)
    if not db_job_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job Profile not found"
        )

    if role_name == "Interviewer":
        if db_job_profile.partner_id != current_user.partner_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to deactivate this partner's job profile"
            )

    # Check if there are any interviews associated with this job profile
    from src.models.interview import Interview
    has_interviews = db.query(Interview).filter(Interview.job_profile_id == job_profile_id).first() is not None

    if has_interviews:
        # If it has interviews, only deactivate (soft delete)
        return crud_job_profile.deactivate_job_profile(db=db, job_profile_id=job_profile_id)
    else:
        # If no interviews, do a hard delete
        return crud_job_profile.delete_job_profile(db=db, job_profile_id=job_profile_id)
