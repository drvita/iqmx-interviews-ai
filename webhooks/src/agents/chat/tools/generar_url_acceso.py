from typing import Annotated

from langchain_core.tools import tool
from langgraph.prebuilt import InjectedState

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def generar_url_acceso(
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")],
) -> str:
    """
    Genera una URL firmada de acceso único (Magic Link) para que el candidato o entrevistador actual
    pueda iniciar sesión automáticamente en la plataforma web de TalentFlow AI desde su navegador
    sin necesidad de contraseña.
    """
    client = get_backend_client()
    try:
        data = client.create_magic_link(
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
    except BackendInternalClientError as e:
        return f"Error: No se pudo generar el enlace en este momento ({e.detail}). Inténtelo más tarde."

    if "error" in data:
        return f"Error: {data['error']}"

    magic_url = data.get("url", "")
    return (
        "Aquí tienes tu enlace de acceso único y seguro. Este enlace expirará en 15 minutos y "
        f"solo puede ser usado una vez:\n\n{magic_url}"
    )
