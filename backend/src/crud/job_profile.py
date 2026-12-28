import uuid

from sqlalchemy.orm import Session

from src.models.job_profile import JobProfile
from src.schemas.job_profile import JobProfileCreate, JobProfileUpdate


def get_job_profile(db: Session, job_profile_id: int) -> JobProfile | None:
    """
    Retrieve a job profile by its ID.
    """
    return db.query(JobProfile).filter(JobProfile.id == job_profile_id).first()

def get_job_profiles(
    db: Session, 
    skip: int = 0, 
    limit: int = 100, 
    is_active: bool | None = None
) -> list[JobProfile]:
    """
    Retrieve job profiles, optionally filtering by active status.
    """
    query = db.query(JobProfile)
    if is_active is not None:
        query = query.filter(JobProfile.is_active == is_active)
    return query.offset(skip).limit(limit).all()

def create_job_profile(
    db: Session,
    job_profile: JobProfileCreate,
) -> JobProfile:
    """
    Create a new job profile.
    """
    db_job_profile = JobProfile(
        title=job_profile.title,
        description=job_profile.description,
        short_description=job_profile.short_description,
        max_messages=job_profile.max_messages,
        system_prompt=job_profile.system_prompt,
        is_active=job_profile.is_active,
        created_by=job_profile.created_by,
        partner_id=job_profile.partner_id,
        start_at=job_profile.start_at,
        end_at=job_profile.end_at,
    )
    db.add(db_job_profile)
    db.commit()
    db.refresh(db_job_profile)
    return db_job_profile


def update_job_profile(
    db: Session,
    db_job_profile: JobProfile,
    job_profile: JobProfileUpdate,
) -> JobProfile:
    """
    Update an existing job profile.
    """
    update_data = job_profile.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_job_profile, field, value)

    db.add(db_job_profile)
    db.commit()
    db.refresh(db_job_profile)
    return db_job_profile

def deactivate_job_profile(db: Session, job_profile_id: int) -> JobProfile | None:
    """
    Soft delete a job profile by setting is_active to False.
    """
    db_job_profile = db.query(JobProfile).filter(JobProfile.id == job_profile_id).first()
    if db_job_profile:
        db_job_profile.is_active = False
        db.add(db_job_profile)
        db.commit()
        db.refresh(db_job_profile)
    return db_job_profile

def delete_job_profile(db: Session, job_profile_id: int) -> JobProfile | None:
    """
    Hard delete a job profile from the database.
    """
    db_job_profile = db.query(JobProfile).filter(JobProfile.id == job_profile_id).first()
    if db_job_profile:
        db.delete(db_job_profile)
        db.commit()
    return db_job_profile

def get_job_profile_by_uuid(db: Session, uuid_str: str) -> JobProfile | None:
    """
    Retrieve a job profile by its UUID.
    """
    if isinstance(uuid_str, str):
        try:
            uuid_val = uuid.UUID(uuid_str)
        except ValueError:
            return None
    else:
        uuid_val = uuid_str
    return db.query(JobProfile).filter(JobProfile.uuid == uuid_val).first()

