import os
import hmac
import hashlib
import json
import unicodedata
import re
from datetime import timedelta, datetime
from fastapi import APIRouter, Depends, HTTPException, status, Request, Header
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel, field_validator
from src.core.config import settings
from src.db.session import get_db
from src.db.redis import get_redis_client
from src.crud import user as crud_user
from src.schemas.auth import LoginRequest, Token
from src.core.security import verify_password, create_access_token
from src.models.role import Role
from src.schemas.user import UserCreate, UserResponse, UserDetailResponse
from src.api.deps import get_current_user
from src.models.user import User
from src.core.security import hash_password, generate_random_password
from src.models.partner import Partner
from src.lib.mailer import MailtrapMailer
from src.schemas.agent_register import AgentRegisterRequest
from src.models.user_identity import UserIdentity
from src.models import Session as UserSession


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

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("La contraseña debe tener al menos 8 caracteres.")
        if not any(c.isupper() for c in v):
            raise ValueError("La contraseña debe contener al menos una letra mayúscula.")
        if not any(c.islower() for c in v):
            raise ValueError("La contraseña debe contener al menos una letra minúscula.")
        if not any(c.isdigit() for c in v):
            raise ValueError("La contraseña debe contener al menos un número.")
        if not any(c in "!@#$%^&*()-_=+" for c in v):
            raise ValueError("La contraseña debe contener al menos un carácter especial (!@#$%^&*()-_=+).")
        return v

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

class MagicLoginRequest(BaseModel):
    token: str

@router.post("/magic-login", response_model=Token)
async def magic_login_endpoint(
    payload: MagicLoginRequest,
    request: Request,
    x_internal_secret: str | None = Header(None, alias="X-Internal-Secret"),
    db: Session = Depends(get_db)
):
    """
    Endpoint that consumes a secure magic login token from Redis,
    verifies its HMAC signature, expiration, and generates a JWT.
    """
    internal_secret = settings.INTERNAL_API_SECRET
    magic_link_secret = settings.MAGIC_LINK_SECRET

    # 1. Verify internal secret to prevent external direct usage
    if not x_internal_secret or x_internal_secret != internal_secret:
        import logging
        logging.getLogger(__name__).warning(
            f"Magic login validation failed: X-Internal-Secret header is "
            f"{'missing' if not x_internal_secret else 'incorrect'}."
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden"
        )

    # 2. Retrieve payload from Redis and DELETE immediately (single-use)
    redis_client = get_redis_client()
    redis_key = f"magic:{payload.token}"
    
    try:
        async with redis_client as client:
            stored_data = await client.get(redis_key)
            if not stored_data:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired access link"
                )
            await client.delete(redis_key)
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Redis error in magic login: {e}")
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access link"
        )

    # 3. Parse JSON and verify HMAC signature
    try:
        data = json.loads(stored_data)
        sig = data.pop("sig", None)
        if not sig:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired access link"
            )

        # Re-create signature over sorted payload keys
        msg = json.dumps(data, sort_keys=True).encode()
        expected_sig = hmac.new(magic_link_secret.encode(), msg, hashlib.sha256).hexdigest()

        if not hmac.compare_digest(sig, expected_sig):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired access link"
            )

        # Verify expiration
        from datetime import datetime, timezone
        exp = data.get("exp")
        if not exp or datetime.now(timezone.utc).timestamp() > exp:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired access link"
            )

        user_id = data.get("user_id")
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access link"
        )

    # 4. Query DB for active user
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access link"
        )

    # 5. Generate JWT token (24 hours)
    role_name = user.role.name if user.role else "candidate"
    token_data = {
        "sub": str(user.id),
        "role": role_name
    }
    expires = timedelta(minutes=1440)
    access_token = create_access_token(data=token_data, expires_delta=expires)

    # 6. Resolve client IP and User-Agent, and register the Session in DB
    x_forwarded_for = request.headers.get("x-forwarded-for")
    if x_forwarded_for:
        ip_address = x_forwarded_for.split(",")[0].strip()
    else:
        ip_address = request.headers.get("x-real-ip") or (request.client.host if request.client else None)
        
    user_agent = request.headers.get("user-agent")

    from src.models import Session as UserSession
    from datetime import datetime as dt

    expires_at = dt.utcnow() + expires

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


def _serialize_user_helper(user: User) -> dict | None:
    if not user:
        return None
    return {
        "id": user.id,
        "role_id": user.role_id,
        "role_name": user.role.name if user.role else None,
        "partner_id": user.partner_id,
        "full_name": user.full_name,
        "email": user.email,
        "is_active": user.is_active,
        "phone": user.phone,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "profile": {
            "id": user.profile.id,
            "birth_date": user.profile.birth_date.isoformat() if user.profile.birth_date else None,
            "preferred_language": user.profile.preferred_language,
            "gender": user.profile.gender,
            "config": user.profile.config,
        } if user.profile else None,
        "identities": [
            {
                "id": identity.id,
                "provider": identity.provider,
                "provider_user_id": identity.provider_user_id,
            }
            for identity in user.identities
        ],
        "cvs": [
            {
                "id": cv.id,
                "title": cv.title,
                "summary": cv.summary,
                "created_at": cv.created_at.isoformat() if cv.created_at else None,
                "has_embedding": cv.embedding is not None,
            }
            for cv in user.cvs
        ] if user.cvs else [],
        "partner": {
            "id": user.partner.id,
            "name": user.partner.name,
        } if user.partner else None
    }


@router.post("/agent-register")
async def agent_register(
    payload: AgentRegisterRequest,
    db: Session = Depends(get_db),
    x_internal_secret: str | None = Header(None, alias="X-Internal-Secret")
):
    """
    Registers a candidate or interviewer from the agent.
    Sends welcome emails, handles database models, associates identities,
    and forwards notifications to telegram admin chat.
    """
    internal_secret = settings.INTERNAL_API_SECRET
    if not x_internal_secret or x_internal_secret != internal_secret:
        import logging
        logging.getLogger(__name__).warning("Agent register validation failed: X-Internal-Secret is incorrect.")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden"
        )

    # Clean roles
    role_clean = payload.role.strip().lower()
    
    # 1. Look up role
    role = db.query(Role).filter(Role.name.ilike(role_clean)).first()
    if not role:
        role = Role(name=payload.role.strip().capitalize(), description=f"{payload.role} Role")
        db.add(role)
        db.flush()

    # 2. Reclutador/Interviewer partner creation/association
    partner_id = None
    if role_clean == "interviewer" and payload.company_name:
        normalized_company = payload.company_name.strip()
        partner = db.query(Partner).filter(Partner.name.ilike(normalized_company)).first()
        if not partner:
            partner = Partner(name=normalized_company, is_active=True)
            db.add(partner)
            db.flush()
        partner_id = partner.id

    # 3. Find if user exists
    user = db.query(User).filter(
        (User.email == payload.email) | (User.phone == payload.phone)
    ).first()

    user_existed = user is not None
    was_password_sent = False

    if not user:
        # Generate random password
        password = generate_random_password()
        pwd_hash = hash_password(password)
        
        user = User(
            role_id=role.id,
            partner_id=partner_id,
            full_name=payload.full_name,
            email=payload.email,
            phone=payload.phone,
            password_hash=pwd_hash,
            is_active=True
        )
        db.add(user)
        db.flush()
        
        # Send welcome email using Mailtrap
        try:
            mailer = MailtrapMailer()
            was_password_sent = mailer.send_welcome_email(
                to_email=payload.email,
                full_name=payload.full_name,
                password=password,
                role=role_clean,
                company_name=payload.company_name
            )
        except Exception as email_err:
            import logging
            logging.getLogger(__name__).error(f"Error dispatching welcome email in agent register: {email_err}")
    else:
        # If user existed, update fields if necessary
        if role_clean == "interviewer":
            user.role_id = role.id
            if partner_id:
                user.partner_id = partner_id
        if not user.phone:
            user.phone = payload.phone
        db.flush()

    # 4. Associate identity
    identity = db.query(UserIdentity).filter_by(
        provider=payload.provider,
        provider_user_id=str(payload.provider_user_id)
    ).first()

    if not identity:
        identity = UserIdentity(
            user_id=user.id,
            provider=payload.provider,
            provider_user_id=str(payload.provider_user_id)
        )
        db.add(identity)
        db.flush()

    db.commit()

    # Reload user with relations for response
    user_with_relations = db.query(User).filter_by(id=user.id).options(
        joinedload(User.profile),
        joinedload(User.identities),
        joinedload(User.role),
        joinedload(User.cvs),
        joinedload(User.partner)
    ).first()

    # 5. Notify telegram admins
    admin_identities = db.query(UserIdentity).join(User).join(Role).filter(
        Role.name.ilike("admin"),
        UserIdentity.provider == "telegram"
    ).all()
    admin_chat_ids = [identity.provider_user_id for identity in admin_identities]

    if admin_chat_ids:
        webhooks_url = os.getenv("WEBHOOKS_SERVICE_URL", "http://webhooks:8000")
        import httpx
        msg = f"📢 *Nuevo Registro*\n\nSe ha registrado un nuevo {role.name}:\n• *Nombre*: {payload.full_name}\n• *Email*: {payload.email}\n• *Teléfono*: {payload.phone}"
        if role_clean == "interviewer" and payload.company_name:
            msg += f"\n• *Empresa*: {payload.company_name}"
            
        notification_payload = {
            "chat_ids": admin_chat_ids,
            "message": msg
        }
        try:
            async with httpx.AsyncClient() as client:
                await client.post(
                    f"{webhooks_url}/api/v1/notifications/admin",
                    json=notification_payload,
                    headers={"X-Internal-Secret": internal_secret},
                    timeout=5.0
                )
        except Exception as notify_err:
            import logging
            logging.getLogger(__name__).error(f"Error notifying telegram admins: {notify_err}")

    return {
        "status": "already_registered" if user_existed else "registered",
        "user": _serialize_user_helper(user_with_relations),
        "password_sent_to_email": was_password_sent
    }


