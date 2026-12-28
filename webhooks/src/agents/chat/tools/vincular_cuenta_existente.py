import json

from langchain_core.tools import tool

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def vincular_cuenta_existente(email: str, provider: str, provider_user_id: str) -> str:
    """
    Vincula una cuenta de usuario existente en la plataforma (candidato o reclutador, identificada por su email)
    con la identidad actual del proveedor de mensajería (como Telegram o WhatsApp).

    Parámetros obligatorios:
      - email: Correo electrónico de la cuenta registrada que se quiere vincular.
      - provider: Canal de comunicación actual (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro de la plataforma del proveedor.
    """
    client = get_backend_client()
    try:
        data = client.link_identity(
            email=email,
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"status": "error", "message": f"Error al vincular cuenta: {e.detail}"})
