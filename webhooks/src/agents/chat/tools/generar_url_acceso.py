import os
import hmac
import hashlib
import json
import uuid
from datetime import datetime, timezone, timedelta
from typing import Annotated
from redis import Redis
from langchain_core.tools import tool

from src.db.session import SessionLocal
from src.models.user import User
from src.models.user_identity import UserIdentity
from langgraph.prebuilt import InjectedState

@tool
def generar_url_acceso(
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")]
) -> str:
    """
    Genera una URL firmada de acceso único (Magic Link) para que el candidato o entrevistador actual
    pueda iniciar sesión automáticamente en la plataforma web de interviewAI desde su navegador
    sin necesidad de contraseña.
    """
    with SessionLocal() as db:
        # 1. Fetch user identity
        identity = db.query(UserIdentity).filter_by(
            provider=provider,
            provider_user_id=str(provider_user_id)
        ).first()
        
        if not identity:
            return "Error: No se encontró una identidad asociada a esta cuenta en la plataforma."
            
        # 2. Fetch user
        user = db.query(User).filter_by(id=identity.user_id).first()
        if not user or not user.is_active:
            return "Error: Su usuario no se encuentra activo o no existe en la plataforma."
            
        # 3. Generate token
        token = str(uuid.uuid4())
        
        # 4. Generate signature and payload
        exp = (datetime.now(timezone.utc) + timedelta(minutes=15)).timestamp()
        payload = {
            "user_id": user.id,
            "email": user.email,
            "identity_id": identity.id,
            "provider": provider,
            "exp": exp
        }
        
        magic_link_secret = os.getenv("MAGIC_LINK_SECRET", "super-secret-key-change-it-in-production")
        msg = json.dumps(payload, sort_keys=True).encode()
        sig = hmac.new(magic_link_secret.encode(), msg, hashlib.sha256).hexdigest()
        payload["sig"] = sig
        
        # 5. Store in Redis with TTL 15 min (900 seconds)
        redis_host = os.getenv("REDIS_HOST", "localhost")
        redis_port = int(os.getenv("REDIS_PORT", "6379"))
        redis_db = int(os.getenv("REDIS_DB", "0"))
        redis_password = os.getenv("REDIS_PASSWORD", None)
        
        try:
            client = Redis(
                host=redis_host,
                port=redis_port,
                db=redis_db,
                password=redis_password,
                decode_responses=True
            )
            client.setex(f"magic:{token}", 900, json.dumps(payload))
        except Exception as e:
            import logging
            logging.getLogger(__name__).error(f"Error connecting to Redis in generar_url_acceso: {e}")
            return "Error: No se pudo generar el enlace en este momento. Inténtelo más tarde."
            
        # 6. Build frontend URL
        frontend_base_url = os.getenv("FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")
        magic_url = f"{frontend_base_url}/auth/magic?token={token}"
        
        return (
            f"Aquí tienes tu enlace de acceso único y seguro. Este enlace expirará en 15 minutos y "
            f"solo puede ser usado una vez:\n\n{magic_url}"
        )
