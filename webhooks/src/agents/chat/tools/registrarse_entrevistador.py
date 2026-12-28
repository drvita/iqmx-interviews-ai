import json
from typing import Annotated

from langchain_core.tools import tool
from langgraph.prebuilt import InjectedState

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def registrarse_entrevistador(
    full_name: str,
    email: str,
    phone: str,
    company_name: str,
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")],
) -> str:
    """
    Registra a un nuevo reclutador/entrevistador (Interviewer) en la base de datos,
    creando la empresa (Partner) si no existe, o asocia su identidad si ya existe.
    Parámetros obligatorios:
      - full_name: Nombre completo del reclutador.
      - email: Correo electrónico de contacto corporativo.
      - phone: Teléfono celular de contacto.
      - company_name: Nombre de la empresa o compañía.
    """
    client = get_backend_client()
    try:
        data = client.register_interviewer(
            full_name=full_name,
            email=email,
            phone=phone,
            company_name=company_name,
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"status": "error", "message": f"Error al registrar entrevistador: {e.detail}"})
