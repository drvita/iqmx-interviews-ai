import json
from typing import Annotated

from langchain_core.tools import tool
from langgraph.prebuilt import InjectedState

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def listar_vacantes_entrevistador(
    provider: Annotated[str, InjectedState("provider")],
    provider_user_id: Annotated[str, InjectedState("provider_user_id")],
) -> str:
    """
    Lista las vacantes o perfiles de puestos de trabajo (Job Profiles) registrados para la empresa
    del reclutador/entrevistador actual. Retorna los detalles de cada vacante, su estado (activo/inactivo),
    el enlace público para visualizar la vacante y el enlace general del portal administrativo para editarlas.
    """
    client = get_backend_client()
    try:
        data = client.list_job_profiles_by_interviewer(
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"error": f"Error al listar vacantes: {e.detail}"})
