import json
from typing import Annotated
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.role import Role
from src.models.partner import Partner
from src.lib.mailer import MailtrapMailer
from src.lib.security import generate_random_password, hash_password
from ..nodes.check_identity import serialize_user
from langgraph.prebuilt import InjectedState

@tool
def registrarse_entrevistador(
    full_name: str,
    email: str,
    phone: str,
    company_name: str,
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")]
) -> str:
    """
    Registra a un nuevo reclutador/entrevistador (Interviewer) en la base de datos, 
    creando la empresa (Partner) si no existe, o asocia su identidad si ya existe.
    Parámetros obligatorios:
      - full_name: Nombre completo del reclutador.
      - email: Correo electrónico de contacto corporativo.
      - phone: Teléfono celular de contacto.
      - company_name: Nombre de la empresa o compañía (ejemplo: 'IQISSMexico').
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
        
        user_existed = user is not None
        was_password_sent = False
        
        if not user:
            # Generate random 16-digit password
            password = generate_random_password()
            pwd_hash = hash_password(password)
            
            # Create user as interviewer
            user = User(
                role_id=role.id,
                partner_id=partner.id,
                full_name=full_name,
                email=email,
                phone=phone,
                password_hash=pwd_hash,
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            
            # Send welcome email using MailtrapMailer
            try:
                mailer = MailtrapMailer()
                was_password_sent = mailer.send_welcome_email(
                    to_email=email,
                    full_name=full_name,
                    password=password,
                    role="interviewer",
                    company_name=normalized_company
                )
            except Exception as e:
                # Log but do not block user creation flow
                print(f"Error dispatching welcome email: {e}")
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
        
        result = {
            "status": "already_registered" if user_existed else "registered",
            "user": serialize_user(user_with_relations),
            "password_sent_to_email": was_password_sent
        }
        return json.dumps(result)
