import json
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from ..nodes.check_identity import serialize_user

@tool
def vincular_cuenta_existente(email: str, provider: str, provider_user_id: str) -> str:
    """
    Vincula una cuenta de usuario existente en la plataforma (candidato o reclutador, identificada por su email)
    con la identidad actual del proveedor de mensajería (como Telegram o WhatsApp).
    
    Parámetros obligatorios:
      - email: Correo electrónico de la cuenta registrada que se quiere vincular.
      - provider: Canal de comunicación actual (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro de la plataforma del proveedor.
    """
    clean_email = email.strip().lower()
    
    with SessionLocal() as db:
        # 1. Check if user exists by email
        user = db.query(User).filter(User.email.ilike(clean_email)).first()
        if not user:
            return json.dumps({
                "status": "error",
                "message": f"El correo electrónico '{email}' no está registrado en la plataforma. Por favor, verifica el correo o regístrate como nuevo usuario."
            })
            
        # 2. Check if identity already exists
        identity = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).first()
        
        if identity:
            # If identity belongs to a different user, rebind it
            if identity.user_id != user.id:
                identity.user_id = user.id
                db.commit()
                db.refresh(identity)
        else:
            # Create new identity link
            identity = UserIdentity(
                user_id=user.id,
                provider=provider,
                provider_user_id=str(provider_user_id)
            )
            db.add(identity)
            db.commit()
            db.refresh(identity)
            
        # 3. Eager load relations for serialization
        user_with_relations = db.query(User).filter_by(id=user.id).options(
            joinedload(User.profile),
            joinedload(User.identities),
            joinedload(User.role),
            joinedload(User.cvs),
            joinedload(User.partner)
        ).first()
        
        result = {
            "status": "linked",
            "user": serialize_user(user_with_relations)
        }
        return json.dumps(result)
