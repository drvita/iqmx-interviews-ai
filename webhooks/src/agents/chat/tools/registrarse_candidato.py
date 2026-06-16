import json
from typing import Annotated
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.role import Role
from src.lib.mailer import MailtrapMailer
from src.lib.security import generate_random_password, hash_password
from ..nodes.check_identity import serialize_user
from langgraph.prebuilt import InjectedState

@tool
def registrarse_candidato(
    full_name: str,
    email: str,
    phone: str,
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")]
) -> str:
    """
    Registra a un nuevo candidato en la base de datos o asocia su identidad si ya existe.
    Parámetros obligatorios:
      - full_name: Nombre completo del candidato.
      - email: Correo electrónico de contacto.
      - phone: Teléfono celular de contacto.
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
            
        user_existed = user is not None
        was_password_sent = False
        
        if not user:
            # Generate random 16-digit password
            password = generate_random_password()
            pwd_hash = hash_password(password)
            
            # Create user
            user = User(
                role_id=role.id,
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
                    role="candidate"
                )
            except Exception as e:
                # Log but do not block user creation flow
                print(f"Error dispatching welcome email: {e}")
            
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
        
        result = {
            "status": "already_registered" if user_existed else "registered",
            "user": serialize_user(user_with_relations),
            "password_sent_to_email": was_password_sent
        }
        return json.dumps(result)
