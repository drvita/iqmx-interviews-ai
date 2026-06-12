import json
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.role import Role
from ..nodes.check_identity import serialize_user

@tool
def registrarse_candidato(full_name: str, email: str, phone: str, provider: str, provider_user_id: str) -> str:
    """
    Registra a un nuevo candidato en la base de datos o asocia su identidad si ya existe.
    Parámetros obligatorios:
      - full_name: Nombre completo del candidato.
      - email: Correo electrónico de contacto.
      - phone: Teléfono celular de contacto.
      - provider: Canal de comunicación (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro de la plataforma del proveedor.
    """
    with SessionLocal() as db:
        # 1. Check if user exists by email or phone
        user = db.query(User).filter(
            (User.email == email) | (User.phone == phone)
        ).first()
        
        # 2. Get role candidate
        role = db.query(Role).filter(Role.name.ilike("candidate")).first()
        if not role:
            role = Role(name="candidate", description="Candidate Role")
            db.add(role)
            db.commit()
            db.refresh(role)
            
        if not user:
            # Create user
            user = User(
                role_id=role.id,
                full_name=full_name,
                email=email,
                phone=phone,
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            
        # 3. Create or update user identity
        identity = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).first()
        
        if not identity:
            identity = UserIdentity(
                user_id=user.id,
                provider=provider,
                provider_user_id=str(provider_user_id)
            )
            db.add(identity)
            db.commit()
            db.refresh(identity)
            
        # Eager load relations for serialization
        user_with_relations = db.query(User).filter_by(id=user.id).options(
            joinedload(User.profile),
            joinedload(User.identities),
            joinedload(User.role),
            joinedload(User.cvs),
            joinedload(User.partner)
        ).first()
        
        return json.dumps(serialize_user(user_with_relations))
