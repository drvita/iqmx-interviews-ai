import json
from typing import Annotated

from langchain_core.tools import tool
from langgraph.prebuilt import InjectedState

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def registrarse_candidato(
    full_name: str,
    email: str,
    phone: str,
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")],
) -> str:
    """
    Registra a un nuevo candidato en la base de datos o asocia su identidad si ya existe.
    Parámetros obligatorios:
      - full_name: Nombre completo del candidato.
      - email: Correo electrónico de contacto.
      - phone: Teléfono celular de contacto.
    """
    client = get_backend_client()
    try:
        data = client.register_candidate(
            full_name=full_name,
            email=email,
            phone=phone,
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"status": "error", "message": f"Error al registrar candidato: {e.detail}"})
