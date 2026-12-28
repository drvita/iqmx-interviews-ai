import hashlib
import hmac
import json
import logging
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from src.core.config import settings
from src.core.security import generate_random_password, hash_password
from src.db.redis import get_redis_client
from src.db.session import get_db
from src.lib.mailer import MailtrapMailer
from src.models.interview import Interview
from src.models.job_profile import JobProfile
from src.models.partner import Partner
from src.models.profile import Profile
from src.models.role import Role
from src.models.user import User
from src.models.user_identity import UserIdentity

logger = logging.getLogger(__name__)


def verify_internal_secret(
    x_internal_secret: str | None = Header(None, alias="X-Internal-Secret"),
) -> None:
    """Validates X-Internal-Secret header using constant-time comparison."""
    expected = settings.INTERNAL_API_SECRET
    if not x_internal_secret or not expected or not hmac.compare_digest(x_internal_secret, expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Invalid or missing internal API secret.",
        )


router = APIRouter(dependencies=[Depends(verify_internal_secret)])


def serialize_user(user: User | None) -> dict[str, Any] | None:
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
        }
        if user.profile
        else None,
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
        ]
        if user.cvs
        else [],
        "partner": {
            "id": user.partner.id,
            "name": user.partner.name,
        }
        if user.partner
        else None,
    }


def _load_user_with_relations(db: Session, user_id: int) -> User | None:
    return (
        db.query(User)
        .filter_by(id=user_id)
        .options(
            joinedload(User.profile),
            joinedload(User.identities),
            joinedload(User.role),
            joinedload(User.cvs),
            joinedload(User.partner),
        )
        .first()
    )


class RegisterCandidateRequest(BaseModel):
    full_name: str
    email: str
    phone: str
    provider: str
    provider_user_id: str


class RegisterInterviewerRequest(BaseModel):
    full_name: str
    email: str
    phone: str
    company_name: str
    provider: str
    provider_user_id: str


class CompleteProfileRequest(BaseModel):
    provider: str
    provider_user_id: str
    birth_date: str
    gender: str
    preferred_language: str = "es"


class LinkIdentityRequest(BaseModel):
    email: str
    provider: str
    provider_user_id: str


class LinkAdminRequest(BaseModel):
    email: str
    code: str
    provider: str
    provider_user_id: str


class MagicLinkRequest(BaseModel):
    provider: str
    provider_user_id: str


@router.get("/users/by-identity")
def get_user_by_identity(
    provider: str = Query(...),
    provider_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    identity = (
        db.query(UserIdentity)
        .filter(
            UserIdentity.provider == provider,
            UserIdentity.provider_user_id == str(provider_user_id),
        )
        .options(
            joinedload(UserIdentity.user).joinedload(User.profile),
            joinedload(UserIdentity.user).joinedload(User.identities),
            joinedload(UserIdentity.user).joinedload(User.role),
            joinedload(UserIdentity.user).joinedload(User.cvs),
            joinedload(UserIdentity.user).joinedload(User.partner),
        )
        .first()
    )
    if identity and identity.user:
        return {"user": serialize_user(identity.user)}
    return {"user": None}


@router.post("/users/register-candidate")
def register_candidate(
    payload: RegisterCandidateRequest,
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter((User.email.ilike(payload.email.strip())) | (User.phone == payload.phone.strip()))
        .first()
    )

    role = db.query(Role).filter(Role.name.ilike("candidate")).first()
    if not role:
        role = Role(name="Candidate", description="Candidate Role")
        db.add(role)
        db.commit()
        db.refresh(role)

    user_existed = user is not None
    was_password_sent = False

    if user and user.role and user.role.name.lower() == "admin":
        return {
            "status": "error",
            "message": "Operación no autorizada. Las cuentas de Administrador deben vincularse mediante código de verificación.",
        }

    existing_provider_identity = (
        db.query(UserIdentity)
        .filter_by(provider=payload.provider, provider_user_id=str(payload.provider_user_id))
        .first()
    )
    if existing_provider_identity and user and existing_provider_identity.user_id != user.id:
        return {
            "status": "error",
            "message": "Esta cuenta del proveedor ya está vinculada a otro usuario.",
        }

    if not user:
        password = generate_random_password()
        pwd_hash = hash_password(password)
        user = User(
            role_id=role.id,
            full_name=payload.full_name,
            email=payload.email.strip().lower(),
            phone=payload.phone.strip(),
            password_hash=pwd_hash,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        try:
            mailer = MailtrapMailer()
            was_password_sent = mailer.send_welcome_email(
                to_email=user.email,
                full_name=payload.full_name,
                password=password,
                role="candidate",
            )
        except Exception as e:
            logger.error(f"Error dispatching candidate welcome email: {e}")

    if not existing_provider_identity:
        identity = UserIdentity(
            user_id=user.id,
            provider=payload.provider,
            provider_user_id=str(payload.provider_user_id),
        )
        db.add(identity)
        db.commit()
        db.refresh(identity)

    user_with_relations = _load_user_with_relations(db, user.id)
    return {
        "status": "already_registered" if user_existed else "registered",
        "user": serialize_user(user_with_relations),
        "password_sent_to_email": was_password_sent,
    }


@router.post("/users/register-interviewer")
def register_interviewer(
    payload: RegisterInterviewerRequest,
    db: Session = Depends(get_db),
):
    normalized_company = payload.company_name.strip()
    partner = db.query(Partner).filter(Partner.name.ilike(normalized_company)).first()
    if not partner:
        partner = Partner(name=normalized_company, is_active=True)
        db.add(partner)
        db.commit()
        db.refresh(partner)

    role = db.query(Role).filter(Role.name.ilike("interviewer")).first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer Role")
        db.add(role)
        db.commit()
        db.refresh(role)

    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter((User.email.ilike(payload.email.strip())) | (User.phone == payload.phone.strip()))
        .first()
    )

    if user and user.role and user.role.name.lower() == "admin":
        return {
            "status": "error",
            "message": "Operación no autorizada. Las cuentas de Administrador deben vincularse mediante código de verificación.",
        }

    existing_provider_identity = (
        db.query(UserIdentity)
        .filter_by(provider=payload.provider, provider_user_id=str(payload.provider_user_id))
        .first()
    )
    if existing_provider_identity and user and existing_provider_identity.user_id != user.id:
        return {
            "status": "error",
            "message": "Esta cuenta del proveedor ya está vinculada a otro usuario.",
        }

    user_existed = user is not None
    was_password_sent = False

    if not user:
        password = generate_random_password()
        pwd_hash = hash_password(password)
        user = User(
            role_id=role.id,
            partner_id=partner.id,
            full_name=payload.full_name,
            email=payload.email.strip().lower(),
            phone=payload.phone.strip(),
            password_hash=pwd_hash,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        try:
            mailer = MailtrapMailer()
            was_password_sent = mailer.send_welcome_email(
                to_email=user.email,
                full_name=payload.full_name,
                password=password,
                role="interviewer",
                company_name=normalized_company,
            )
        except Exception as e:
            logger.error(f"Error dispatching interviewer welcome email: {e}")
    else:
        # Never overwrite an existing user's role_id or partner_id without explicit authorization.
        if not user.phone and payload.phone.strip():
            user.phone = payload.phone.strip()
            db.commit()

    if not existing_provider_identity:
        identity = UserIdentity(
            user_id=user.id,
            provider=payload.provider,
            provider_user_id=str(payload.provider_user_id),
        )
        db.add(identity)
        db.commit()
        db.refresh(identity)

    user_with_relations = _load_user_with_relations(db, user.id)
    return {
        "status": "already_registered" if user_existed else "registered",
        "user": serialize_user(user_with_relations),
        "password_sent_to_email": was_password_sent,
    }


@router.post("/users/complete-profile")
def complete_profile(
    payload: CompleteProfileRequest,
    db: Session = Depends(get_db),
):
    try:
        b_date = datetime.strptime(payload.birth_date.strip(), "%Y-%m-%d").date()
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Formato de fecha inválido '{payload.birth_date}'. Debe ser AAAA-MM-DD.",
        ) from e

    gender_map = {
        "male": "male",
        "masculino": "male",
        "hombre": "male",
        "m": "male",
        "female": "female",
        "femenino": "female",
        "mujer": "female",
        "f": "female",
        "other": "other",
        "otro": "other",
        "otra": "other",
        "no binario": "other",
        "non-binary": "other",
        "prefer_not_to_say": "prefer_not_to_say",
        "prefiero no decirlo": "prefer_not_to_say",
        "prefiero no especificar": "prefer_not_to_say",
        "no especificado": "prefer_not_to_say",
    }
    normalized_gender = gender_map.get(payload.gender.strip().lower(), "other")

    identity = (
        db.query(UserIdentity)
        .filter_by(provider=payload.provider, provider_user_id=str(payload.provider_user_id))
        .first()
    )
    if not identity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró identidad para el proveedor {payload.provider} y user_id {payload.provider_user_id}.",
        )

    user = db.query(User).filter_by(id=identity.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")

    profile = db.query(Profile).filter_by(user_id=user.id).first()
    if not profile:
        profile = Profile(
            user_id=user.id,
            birth_date=b_date,
            gender=normalized_gender,
            preferred_language=payload.preferred_language,
        )
        db.add(profile)
    else:
        profile.birth_date = b_date
        profile.gender = normalized_gender
        profile.preferred_language = payload.preferred_language

    db.commit()
    user_with_relations = _load_user_with_relations(db, user.id)
    return serialize_user(user_with_relations)


@router.post("/users/link-identity")
def link_identity(
    payload: LinkIdentityRequest,
    db: Session = Depends(get_db),
):
    clean_email = payload.email.strip().lower()
    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter(User.email.ilike(clean_email))
        .first()
    )
    if not user:
        return {
            "status": "error",
            "message": f"El correo electrónico '{payload.email}' no está registrado en la plataforma. Por favor, verifica el correo o regístrate como nuevo usuario.",
        }

    if user.role and user.role.name.lower() == "admin":
        return {
            "status": "error",
            "message": "Operación no autorizada. Las cuentas de Administrador deben vincularse mediante código de verificación.",
        }

    identity = (
        db.query(UserIdentity)
        .filter_by(provider=payload.provider, provider_user_id=str(payload.provider_user_id))
        .first()
    )
    if identity:
        if identity.user_id != user.id:
            return {
                "status": "error",
                "message": "Esta cuenta del proveedor ya está vinculada a otro usuario.",
            }
    else:
        identity = UserIdentity(
            user_id=user.id,
            provider=payload.provider,
            provider_user_id=str(payload.provider_user_id),
        )
        db.add(identity)
        db.commit()
        db.refresh(identity)

    user_with_relations = _load_user_with_relations(db, user.id)
    return {"status": "linked", "user": serialize_user(user_with_relations)}


@router.post("/users/link-admin")
async def link_admin(
    payload: LinkAdminRequest,
    db: Session = Depends(get_db),
):
    clean_email = payload.email.strip().lower()
    input_code = payload.code.strip().upper()

    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter(User.email.ilike(clean_email))
        .first()
    )
    if not user:
        return {
            "status": "error",
            "message": f"El correo electrónico '{payload.email}' no está registrado en la plataforma. Por favor, introduce un correo válido.",
        }

    role_name = user.role.name if user.role else ""
    if role_name.lower() != "admin":
        return {
            "status": "error",
            "message": "Operación no autorizada. Solo las cuentas con rol de Administrador pueden ser vinculadas mediante este canal.",
        }

    try:
        redis_client = get_redis_client()
    except Exception:
        return {
            "status": "error",
            "message": "Error temporal de conexión. Por favor, inténtelo más tarde.",
        }

    user_key = f"telegram_link:user:{user.id}"
    saved_code = await redis_client.get(user_key)
    if not saved_code:
        return {
            "status": "error",
            "message": "No existe ningún código de vinculación activo para este correo electrónico. Por favor, genera un nuevo código en tu panel administrativo.",
        }

    code_key = f"telegram_link:code:{saved_code}"
    stored_data_str = await redis_client.get(code_key)
    if not stored_data_str:
        await redis_client.delete(user_key)
        return {
            "status": "error",
            "message": "El código de vinculación ha expirado. Por favor, genera un nuevo código en tu panel administrativo.",
        }

    stored_data = json.loads(stored_data_str)

    if not hmac.compare_digest(input_code, saved_code):
        attempts = stored_data.get("attempts", 3) - 1
        if attempts <= 0:
            await redis_client.delete(code_key)
            await redis_client.delete(user_key)
            return {
                "status": "error",
                "message": "El código ingresado es incorrecto y se ha bloqueado tras 3 intentos fallidos. Deberás generar un nuevo código en la plataforma.",
            }
        stored_data["attempts"] = attempts
        ttl = await redis_client.ttl(code_key)
        if ttl > 0:
            await redis_client.setex(code_key, ttl, json.dumps(stored_data))
        else:
            await redis_client.set(code_key, json.dumps(stored_data))
        return {
            "status": "error",
            "message": f"El código de verificación ingresado es incorrecto. Te quedan {attempts} intentos antes de que el código sea bloqueado.",
        }

    existing_user_link = (
        db.query(UserIdentity).filter_by(user_id=user.id, provider=payload.provider).first()
    )
    if existing_user_link:
        return {
            "status": "error",
            "message": "Tu usuario ya tiene una cuenta de Telegram vinculada. Si deseas transferirla, primero desvincula la cuenta actual desde el panel.",
        }

    existing_provider_link = (
        db.query(UserIdentity)
        .filter_by(provider=payload.provider, provider_user_id=str(payload.provider_user_id))
        .first()
    )
    if existing_provider_link:
        return {
            "status": "error",
            "message": "Esta cuenta de Telegram ya está vinculada a otro usuario.",
        }

    new_identity = UserIdentity(
        user_id=user.id,
        provider=payload.provider,
        provider_user_id=str(payload.provider_user_id),
    )
    db.add(new_identity)
    db.commit()
    db.refresh(new_identity)

    await redis_client.delete(code_key)
    await redis_client.delete(user_key)

    user_with_relations = _load_user_with_relations(db, user.id)
    return {
        "status": "linked",
        "message": "¡Vinculación exitosa! Tu cuenta de Administrador se ha vinculado de forma correcta al bot de Telegram.",
        "user": serialize_user(user_with_relations),
    }


@router.post("/users/magic-link")
async def create_magic_link(
    payload: MagicLinkRequest,
    db: Session = Depends(get_db),
):
    identity = (
        db.query(UserIdentity)
        .filter_by(provider=payload.provider, provider_user_id=str(payload.provider_user_id))
        .first()
    )
    if not identity:
        return {
            "error": "No se encontró una identidad asociada a esta cuenta en la plataforma."
        }

    user = db.query(User).filter_by(id=identity.user_id).first()
    if not user or not user.is_active:
        return {
            "error": "Su usuario no se encuentra activo o no existe en la plataforma."
        }

    token = str(uuid.uuid4())
    exp = (datetime.now(timezone.utc) + timedelta(minutes=15)).timestamp()
    token_payload = {
        "user_id": user.id,
        "email": user.email,
        "identity_id": identity.id,
        "provider": payload.provider,
        "exp": exp,
    }
    msg = json.dumps(token_payload, sort_keys=True).encode()
    sig = hmac.new(settings.MAGIC_LINK_SECRET.encode(), msg, hashlib.sha256).hexdigest()
    token_payload["sig"] = sig

    try:
        redis_client = get_redis_client()
        await redis_client.setex(f"magic:{token}", 900, json.dumps(token_payload))
    except Exception as e:
        logger.error(f"Error connecting to Redis in create_magic_link: {e}")
        return {
            "error": "No se pudo generar el enlace en este momento. Inténtelo más tarde."
        }

    frontend_base_url = os.getenv("FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")
    magic_url = f"{frontend_base_url}/auth/magic?token={token}"
    return {"url": magic_url}


@router.get("/job-profiles/match")
def match_job_profiles(
    provider: str = Query(...),
    provider_user_id: str = Query(...),
    limit: int = Query(4, ge=1, le=20),
    db: Session = Depends(get_db),
):
    identity = (
        db.query(UserIdentity)
        .filter_by(provider=provider, provider_user_id=str(provider_user_id))
        .options(joinedload(UserIdentity.user).joinedload(User.cvs))
        .first()
    )
    if not identity or not identity.user:
        return {"error": "No se encontró ningún candidato asociado a esta cuenta."}

    user = identity.user
    if not user.cvs:
        return {
            "error": "No tienes ningún currículum (CV) registrado. Por favor, sube tu CV en el portal antes de buscar vacantes."
        }

    latest_cv = sorted(user.cvs, key=lambda c: c.created_at or c.id, reverse=True)[0]
    if latest_cv.embedding is None:
        return {
            "error": "Tu currículum (CV) se está procesando actualmente. Inténtalo de nuevo en unos momentos."
        }

    existing_job_ids = [
        j[0]
        for j in db.query(Interview.job_profile_id)
        .filter(Interview.candidate_id == user.id)
        .all()
    ]

    try:
        distance_expr = JobProfile.embedding.cosine_distance(latest_cv.embedding)
        query = db.query(JobProfile, distance_expr.label("distance")).filter(
            JobProfile.is_active == True,  # noqa: E712
            JobProfile.embedding != None,  # noqa: E711
        )
        if existing_job_ids:
            query = query.filter(JobProfile.id.not_in(existing_job_ids))

        results = query.order_by(distance_expr.asc()).limit(limit).all()

        try:
            match_threshold = float(os.getenv("MATCH_THRESHOLD", "58"))
        except ValueError:
            match_threshold = 58.0

        vacancies = []
        for jp, dist in results:
            sim = 1.0 - dist if dist is not None else 0.0
            min_sim = 0.62
            max_sim = 0.85
            if sim <= min_sim:
                pct = 0.0
            elif sim >= max_sim:
                pct = 100.0
            else:
                pct = ((sim - min_sim) / (max_sim - min_sim)) * 100.0
            match_pct = round(pct, 2)
            if match_pct >= match_threshold:
                vacancies.append(
                    {
                        "id": jp.id,
                        "title": jp.title,
                        "short_description": jp.short_description,
                        "description": (
                            jp.description[:250] + "..."
                            if jp.description and len(jp.description) > 250
                            else jp.description
                        ),
                        "match_percentage": match_pct,
                    }
                )
        return vacancies
    except Exception as e:
        logger.error(f"Error doing semantic matching search: {e}")
        return {"error": "Error al buscar vacantes coincidentes."}


@router.get("/job-profiles/by-interviewer")
def list_job_profiles_by_interviewer(
    provider: str = Query(...),
    provider_user_id: str = Query(...),
    db: Session = Depends(get_db),
):
    frontend_base_url = os.getenv("FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")

    identity = (
        db.query(UserIdentity)
        .filter_by(provider=provider, provider_user_id=str(provider_user_id))
        .options(joinedload(UserIdentity.user).joinedload(User.role))
        .first()
    )
    if not identity or not identity.user:
        return {"error": "No se encontró ningún reclutador asociado a esta cuenta."}

    user = identity.user
    if not user.role or user.role.name.lower() != "interviewer":
        return {
            "error": "Esta herramienta sólo está disponible para reclutadores o entrevistadores."
        }

    if not user.partner_id:
        return {
            "error": "El reclutador no está asignado a ninguna empresa (partner_id es nulo)."
        }

    job_profiles = (
        db.query(JobProfile)
        .filter_by(partner_id=user.partner_id)
        .order_by(JobProfile.created_at.desc())
        .all()
    )
    if not job_profiles:
        return {
            "message": "No se encontraron vacantes registradas para tu empresa.",
            "edit_url": f"{frontend_base_url}/interviewer/profiles",
        }

    return [
        {
            "id": jp.id,
            "title": jp.title,
            "is_active": jp.is_active,
            "short_description": jp.short_description,
            "view_url": f"{frontend_base_url}/job-profile/{jp.uuid}",
            "edit_url": f"{frontend_base_url}/interviewer/profiles",
        }
        for jp in job_profiles
    ]


@router.get("/interviews/notifications")
def get_interview_notifications(
    email: str = Query(...),
    db: Session = Depends(get_db),
):
    clean_email = email.strip().lower()
    user = db.query(User).filter(User.email.ilike(clean_email)).first()
    if not user:
        return {
            "status": "error",
            "message": f"No se encontró ningún candidato registrado con el correo {email}.",
        }

    interviews = (
        db.query(Interview)
        .filter(Interview.candidate_id == user.id)
        .options(joinedload(Interview.job_profile))
        .order_by(Interview.created_at.desc())
        .all()
    )
    if not interviews:
        return {
            "status": "ok",
            "message": "No tienes entrevistas o notificaciones pendientes en este momento.",
        }

    return [
        {
            "interview_id": i.id,
            "job_title": i.job_profile.title if i.job_profile else "Puesto no definido",
            "status": i.status,
            "scheduled_at": i.scheduled_at.isoformat() if i.scheduled_at else None,
            "score": float(i.score) if i.score is not None else None,
            "created_at": i.created_at.isoformat() if i.created_at else None,
        }
        for i in interviews
    ]
