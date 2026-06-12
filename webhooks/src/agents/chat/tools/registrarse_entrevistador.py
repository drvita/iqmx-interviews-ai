import json
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.role import Role
from src.models.partner import Partner
from ..nodes.check_identity import serialize_user

@tool
def registrarse_entrevistador(full_name: str, email: str, phone: str, company_name: str, provider: str, provider_user_id: str) -> str:
    """
    Registra a un nuevo reclutador/entrevistador (Interviewer) en la base de datos, 
    creando la empresa (Partner) si no existe, o asocia su identidad si ya existe.
    Parámetros obligatorios:
      - full_name: Nombre completo del reclutador.
      - email: Correo electrónico de contacto corporativo.
      - phone: Teléfono celular de contacto.
      - company_name: Nombre de la empresa o compañía (ejemplo: 'IQISSMexico').
      - provider: Canal de comunicación (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro de la plataforma del proveedor.
    """
    with SessionLocal() as db:
        # 1. Look up or create the company (Partner)
        normalized_company = company_name.strip()
        partner = db.query(Partner).filter(Partner.name.ilike(normalized_company)).first()
        if not partner:
            partner = Partner(name=normalized_company, is_active=True)
            db.add(partner)
            db.commit()
            db.refresh(partner)
            
        # 2. Get the Interviewer role
        role = db.query(Role).filter(Role.name.ilike("interviewer")).first()
        if not role:
            role = Role(name="Interviewer", description="Interviewer Role")
            db.add(role)
            db.commit()
            db.refresh(role)
            
        # 3. Check if user already exists by email or phone
        user = db.query(User).filter(
            (User.email == email) | (User.phone == phone)
        ).first()
        
        if not user:
            # Create user as interviewer
            user = User(
                role_id=role.id,
                partner_id=partner.id,
                full_name=full_name,
                email=email,
                phone=phone,
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            # Update role and partner if not set, or ensure interviewer role is set
            user.role_id = role.id
            user.partner_id = partner.id
            if not user.phone:
                user.phone = phone
            db.commit()
            
        # 4. Create or update user identity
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
            
        # 5. Eager load relations for serialization (including the new partner relation)
        user_with_relations = db.query(User).filter_by(id=user.id).options(
            joinedload(User.profile),
            joinedload(User.identities),
            joinedload(User.role),
            joinedload(User.cvs),
            joinedload(User.partner)
        ).first()
        
        return json.dumps(serialize_user(user_with_relations))
