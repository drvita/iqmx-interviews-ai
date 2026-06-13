import json
from datetime import datetime
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from src.models.profile import Profile
from ..nodes.check_identity import serialize_user

@tool
def completar_perfil(birth_date: str, gender: str, provider: str, provider_user_id: str, preferred_language: str = "es") -> str:
    """
    Completa los campos restantes del perfil de un candidato (fecha de nacimiento y género).
    Parámetros obligatorios:
      - birth_date: Fecha de nacimiento en formato AAAA-MM-DD (ejemplo: '1995-10-22').
      - gender: Género del candidato. Valores aceptados: 'male' (masculino), 'female' (femenino),
                'other' (otro), 'prefer_not_to_say' (prefiero no decirlo).
      - provider: Canal de comunicación (ejemplo: 'telegram').
      - provider_user_id: ID del usuario dentro del proveedor.
      - preferred_language: Idioma preferido ('es' o 'en').
    """
    try:
        b_date = datetime.strptime(birth_date.strip(), "%Y-%m-%d").date()
    except ValueError as e:
        raise ValueError(f"Formato de fecha inválido '{birth_date}'. Debe ser AAAA-MM-DD.") from e

    # Normalize gender: the LLM may produce Spanish/English variants.
    # Backend only accepts: 'male', 'female', 'other', 'prefer_not_to_say'
    _GENDER_MAP: dict[str, str] = {
        # male
        "male": "male", "masculino": "male", "hombre": "male", "m": "male",
        # female
        "female": "female", "femenino": "female", "mujer": "female", "f": "female",
        # other
        "other": "other", "otro": "other", "otra": "other", "no binario": "other", "non-binary": "other",
        # prefer_not_to_say
        "prefer_not_to_say": "prefer_not_to_say", "prefiero no decirlo": "prefer_not_to_say",
        "prefiero no especificar": "prefer_not_to_say", "no especificado": "prefer_not_to_say",
    }
    normalized_gender = _GENDER_MAP.get(gender.strip().lower(), "other")

    with SessionLocal() as db:
        identity = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).first()
        
        if not identity:
            raise ValueError(f"No se encontró identidad para el proveedor {provider} y user_id {provider_user_id}.")
            
        user = db.query(User).filter_by(id=identity.user_id).first()
        if not user:
            raise ValueError("Usuario no encontrado.")
            
        # Get or create profile
        profile = db.query(Profile).filter_by(user_id=user.id).first()
        if not profile:
            profile = Profile(
                user_id=user.id,
                birth_date=b_date,
                gender=normalized_gender,
                preferred_language=preferred_language
            )
            db.add(profile)
        else:
            profile.birth_date = b_date
            profile.gender = normalized_gender
            profile.preferred_language = preferred_language
            
        db.commit()
        
        # Load user with relations for serialization
        user_with_relations = db.query(User).filter_by(id=user.id).options(
            joinedload(User.profile),
            joinedload(User.identities),
            joinedload(User.role),
            joinedload(User.cvs),
            joinedload(User.partner)
        ).first()
        
        return json.dumps(serialize_user(user_with_relations))
