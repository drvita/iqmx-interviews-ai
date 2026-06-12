from typing import Optional, Dict, Any
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from ..state import AgentState

def serialize_user(user: User) -> Optional[Dict[str, Any]]:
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

def check_identity_node(state: AgentState) -> dict:
    """
    Checks if a user identity exists for the given provider and provider_user_id.
    Loads the user with their profile and updates the state.
    """
    provider = state.get("provider")
    provider_user_id = state.get("provider_user_id")
    
    if not provider or not provider_user_id:
        return {"user": None}
    
    with SessionLocal() as db:
        identity = db.query(UserIdentity).filter(
            UserIdentity.provider == provider,
            UserIdentity.provider_user_id == str(provider_user_id)
        ).options(
            joinedload(UserIdentity.user).joinedload(User.profile),
            joinedload(UserIdentity.user).joinedload(User.identities),
            joinedload(UserIdentity.user).joinedload(User.role),
            joinedload(UserIdentity.user).joinedload(User.cvs),
            joinedload(UserIdentity.user).joinedload(User.partner)
        ).first()
        
        if identity and identity.user:
            return {"user": serialize_user(identity.user)}
        return {"user": None}
