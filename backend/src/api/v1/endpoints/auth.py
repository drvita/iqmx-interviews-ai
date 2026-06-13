from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel

from src.db.session import get_db
from src.crud import user as crud_user
from src.schemas.auth import LoginRequest, Token
from src.core.security import verify_password, create_access_token
from src.models.role import Role
from src.schemas.user import UserCreate, UserResponse, UserDetailResponse
from src.api.deps import get_current_user
from src.models.user import User

import unicodedata
import re
from src.core.security import hash_password
from src.models.partner import Partner
from src.lib.mailer import MailtrapMailer

def clean_and_normalize_name(name: str) -> str:
    """Collapses multiple spaces to a single space and strips whitespace."""
    if not name:
        return ""
    return re.sub(r'\s+', ' ', name).strip()

def get_normalized_comparison_key(name: str) -> str:
    """Normalizes Unicode text to strip accents, collapse spaces, and convert to lowercase."""
    if not name:
        return ""
    # NFKD decomposes characters (e.g., 'é' -> 'e' + accent mark)
    nfkd_form = unicodedata.normalize('NFKD', name)
    # Filter out combining diacritical marks
    without_accents = "".join([c for c in nfkd_form if not unicodedata.combining(c)])
    # Lowercase, collapse spaces, and strip
    return re.sub(r'\s+', ' ', without_accents).strip().lower()

class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: str = "Candidate"
    company_name: str | None = None

router = APIRouter()

@router.post("/login", response_model=Token)
def login_endpoint(
    payload: LoginRequest, 
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Endpoint for user authentication. Validates email and password,
    returning a JWT access token if valid.
    """
    user = crud_user.get_user_by_email(db, email=payload.email)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Get user role name
    role_name = user.role.name if user.role else "candidate"
    
    # Generate token payload
    token_data = {
        "sub": str(user.id),
        "role": role_name
    }
    
    # Token expiration time (24 hours)
    expires = timedelta(minutes=1440)
    access_token = create_access_token(data=token_data, expires_delta=expires)
    
    # Resolve original client IP and User-Agent
    x_forwarded_for = request.headers.get("x-forwarded-for")
    if x_forwarded_for:
        ip_address = x_forwarded_for.split(",")[0].strip()
    else:
        ip_address = request.headers.get("x-real-ip") or (request.client.host if request.client else None)
        
    user_agent = request.headers.get("user-agent")

    from src.models import Session as UserSession
    from datetime import datetime
    
    expires_at = datetime.utcnow() + expires
    
    db_session = UserSession(
        user_id=user.id,
        ip_address=ip_address,
        user_agent=user_agent,
        token=access_token,
        is_active=True,
        expires_at=expires_at
    )
    db.add(db_session)
    db.commit()
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserDetailResponse)
def get_me_endpoint(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Endpoint that returns the current authenticated user details.
    """
    return db.query(User).options(
        joinedload(User.role),
        joinedload(User.partner),
        joinedload(User.profile),
        joinedload(User.identities)
    ).filter(User.id == current_user.id).first()

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_endpoint(payload: RegisterRequest, db: Session = Depends(get_db)):
    """
    Endpoint for public candidate or interviewer registration.
    """
    # 1. Enforce allowed roles
    if payload.role not in ["Candidate", "Interviewer"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only Candidate and Interviewer roles can register"
        )

    # 2. Check if email is already registered
    db_user = crud_user.get_user_by_email(db, email=payload.email)
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # 3. Check role in database
    role = db.query(Role).filter(Role.name == payload.role).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Role '{payload.role}' not found in database"
        )

    partner_id = None

    # 4. If interviewer, validate company/partner name
    if payload.role == "Interviewer":
        if not payload.company_name or not payload.company_name.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Company name is required for interviewer"
            )
        
        # Clean company name
        cleaned_company_name = clean_and_normalize_name(payload.company_name)
        normalized_input_key = get_normalized_comparison_key(cleaned_company_name)

        # Retrieve all partners and check for duplicates (insensitive to accents/extra spaces)
        all_partners = db.query(Partner).all()
        for partner in all_partners:
            if get_normalized_comparison_key(partner.name) == normalized_input_key:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Partner with this name already registered"
                )

    # 5. Insert objects inside a single transaction
    try:
        if payload.role == "Interviewer":
            cleaned_company_name = clean_and_normalize_name(payload.company_name)
            db_partner = Partner(
                name=cleaned_company_name,
                is_active=True
            )
            db.add(db_partner)
            db.flush() # Populate db_partner.id without committing
            partner_id = db_partner.id
        
        db_user = User(
            role_id=role.id,
            partner_id=partner_id,
            full_name=payload.full_name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            is_active=True
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)

        # Send welcome email via Mailtrap
        try:
            mailer = MailtrapMailer()
            mailer.send_welcome_email(
                to_email=payload.email,
                full_name=payload.full_name,
                role=payload.role,  # "Candidate" or "Interviewer"
                company_name=payload.company_name
            )
        except Exception as email_err:
            # Do not block registration if email fails
            import logging
            logging.getLogger(__name__).error(f"Error sending welcome email in backend registration: {email_err}")

        return db_user
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error registering user: {str(e)}"
        )
