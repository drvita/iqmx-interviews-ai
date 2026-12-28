import json
from datetime import datetime

from langchain_core.tools import tool

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def completar_perfil(
    birth_date: str,
    gender: str,
    provider: str,
    provider_user_id: str,
    preferred_language: str = "es",
) -> str:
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
        datetime.strptime(birth_date.strip(), "%Y-%m-%d").date()
    except ValueError as e:
        raise ValueError(
            f"Formato de fecha inválido '{birth_date}'. Debe ser AAAA-MM-DD."
        ) from e

    client = get_backend_client()
    try:
        user_data = client.complete_profile(
            provider=provider,
            provider_user_id=str(provider_user_id),
            birth_date=birth_date.strip(),
            gender=gender,
            preferred_language=preferred_language,
        )
        return json.dumps(user_data)
    except BackendInternalClientError as e:
        raise ValueError(e.detail) from e
