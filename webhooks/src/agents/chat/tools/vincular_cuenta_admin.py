import json
import os
from typing import Annotated
from redis import Redis
from langchain_core.tools import tool
from sqlalchemy.orm import joinedload
from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from ..nodes.check_identity import serialize_user
from langgraph.prebuilt import InjectedState

@tool
def vincular_cuenta_admin(
    email: str,
    code: str,
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")]
) -> str:
    """
    Vincula una cuenta de usuario administrador existente en la plataforma (identificada por su email)
    con la identidad actual del proveedor de mensajería (como Telegram) utilizando un código de verificación.
    
    Parámetros obligatorios:
      - email: Correo electrónico de la cuenta administrativa.
      - code: Código de verificación de 5 caracteres alfanuméricos provisto por el usuario.
    """
    clean_email = email.strip().lower()
    input_code = code.strip().upper()
    
    # 1. Connect to Redis (synchronous client)
    redis_host = os.getenv("REDIS_HOST", "localhost")
    redis_port = int(os.getenv("REDIS_PORT", "6379"))
    redis_db = int(os.getenv("REDIS_DB", "0"))
    redis_password = os.getenv("REDIS_PASSWORD", None)
    
    try:
        redis_client = Redis(
            host=redis_host,
            port=redis_port,
            db=redis_db,
            password=redis_password,
            decode_responses=True
        )
    except Exception as e:
        return json.dumps({
            "status": "error",
            "message": "Error temporal de conexión. Por favor, inténtelo más tarde."
        })

    with SessionLocal() as db:
        # 2. Check if user exists and has administrative role (Admin only)
        user = db.query(User).options(joinedload(User.role)).filter(User.email.ilike(clean_email)).first()
        if not user:
            return json.dumps({
                "status": "error",
                "message": f"El correo electrónico '{email}' no está registrado en la plataforma. Por favor, introduce un correo válido."
            })
            
        role_name = user.role.name if user.role else ""
        if role_name != "Admin":
            return json.dumps({
                "status": "error",
                "message": "Operación no autorizada. Solo las cuentas con rol de Administrador pueden ser vinculadas mediante este canal."
            })

        # 3. Fetch active code details from Redis
        user_key = f"telegram_link:user:{user.id}"
        saved_code = redis_client.get(user_key)
        
        if not saved_code:
            return json.dumps({
                "status": "error",
                "message": "No existe ningún código de vinculación activo para este correo electrónico. Por favor, genera un nuevo código en tu panel administrativo."
            })

        code_key = f"telegram_link:code:{saved_code}"
        stored_data_str = redis_client.get(code_key)
        
        if not stored_data_str:
            # Cleanup mismatch indices
            redis_client.delete(user_key)
            return json.dumps({
                "status": "error",
                "message": "El código de vinculación ha expirado. Por favor, genera un nuevo código en tu panel administrativo."
            })

        stored_data = json.loads(stored_data_str)
        
        # 4. Compare verification codes
        if input_code != saved_code:
            # Decrement attempts left
            attempts = stored_data.get("attempts", 3) - 1
            if attempts <= 0:
                # Wipe keys due to exhaustion
                redis_client.delete(code_key)
                redis_client.delete(user_key)
                return json.dumps({
                    "status": "error",
                    "message": "El código ingresado es incorrecto y se ha bloqueado tras 3 intentos fallidos. Deberás generar un nuevo código en la plataforma."
                })
            else:
                # Update attempts left and preserve remaining TTL
                stored_data["attempts"] = attempts
                ttl = redis_client.ttl(code_key)
                if ttl > 0:
                    redis_client.setex(code_key, ttl, json.dumps(stored_data))
                else:
                    redis_client.set(code_key, json.dumps(stored_data))
                
                return json.dumps({
                    "status": "error",
                    "message": f"El código de verificación ingresado es incorrecto. Te quedan {attempts} intentos antes de que el código sea bloqueado."
                })

        # 5. Check if the user is already linked with Telegram in DB
        existing_user_link = db.query(UserIdentity).filter_by(
            user_id=user.id,
            provider="telegram"
        ).first()
        
        if existing_user_link:
            return json.dumps({
                "status": "error",
                "message": "Tu usuario ya tiene una cuenta de Telegram vinculada. Si deseas transferirla, primero desvincula la cuenta actual desde el panel."
            })

        # 6. Check if the provider ID is already linked to ANOTHER user (Security leak avoidance)
        existing_provider_link = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).first()
        
        if existing_provider_link:
            return json.dumps({
                "status": "error",
                "message": "Esta cuenta de Telegram ya está vinculada a otro usuario."
            })

        # 7. Create user identity link
        new_identity = UserIdentity(
            user_id=user.id,
            provider=provider,
            provider_user_id=str(provider_user_id)
        )
        db.add(new_identity)
        db.commit()
        db.refresh(new_identity)
        
        # Clean up Redis keys on success
        redis_client.delete(code_key)
        redis_client.delete(user_key)
        
        # 8. Return successfully linked user data
        user_with_relations = db.query(User).filter_by(id=user.id).options(
            joinedload(User.profile),
            joinedload(User.identities),
            joinedload(User.role),
            joinedload(User.cvs),
            joinedload(User.partner)
        ).first()
        
        return json.dumps({
            "status": "linked",
            "message": "¡Vinculación exitosa! Tu cuenta de Administrador se ha vinculado de forma correcta al bot de Telegram.",
            "user": serialize_user(user_with_relations)
        })
