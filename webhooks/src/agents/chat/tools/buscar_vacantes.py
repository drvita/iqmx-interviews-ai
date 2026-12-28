import json

from langchain_core.tools import tool

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def buscar_vacantes(provider: str, provider_user_id: str, limit: int = 4) -> str:
    """
    Busca vacantes o perfiles de puestos de trabajo recomendados para el candidato (Job Profiles)
    realizando una búsqueda semántica de coincidencia (matching) usando el embedding del CV del candidato.
    Parámetros obligatorios:
      - provider: Canal de comunicación (ejemplo: 'telegram', 'whatsapp').
      - provider_user_id: ID del usuario dentro del proveedor.
      - limit: Número máximo de vacantes a retornar.
    """
    client = get_backend_client()
    try:
        data = client.match_job_profiles(
            provider=provider,
            provider_user_id=str(provider_user_id),
            limit=limit,
        )
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"error": f"Error al buscar vacantes coincidentes: {e.detail}"})
