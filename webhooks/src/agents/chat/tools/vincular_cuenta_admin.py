import json
from typing import Annotated

from langchain_core.tools import tool
from langgraph.prebuilt import InjectedState

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def vincular_cuenta_admin(
    email: str,
    code: str,
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")],
) -> str:
    """
    Vincula una cuenta de usuario administrador existente en la plataforma (identificada por su email)
    con la identidad actual del proveedor de mensajería (como Telegram) utilizando un código de verificación.

    Parámetros obligatorios:
      - email: Correo electrónico de la cuenta administrativa.
      - code: Código de verificación de 5 caracteres alfanuméricos provisto por el usuario.
    """
    client = get_backend_client()
    try:
        data = client.link_admin(
            email=email,
            code=code,
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"status": "error", "message": f"Error al vincular cuenta administrativa: {e.detail}"})
