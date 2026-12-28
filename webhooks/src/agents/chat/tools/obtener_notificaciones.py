import json

from langchain_core.tools import tool

from src.services.backend_client import BackendInternalClientError, get_backend_client


@tool
def obtener_notificaciones(email: str) -> str:
    """
    Obtiene las entrevistas agendadas, pendientes o completadas del candidato, filtrando por su correo electrónico.
    Parámetro obligatorio:
      - email: Correo electrónico del candidato con el que está registrado.
    """
    client = get_backend_client()
    try:
        data = client.get_interview_notifications(email=email)
        return json.dumps(data)
    except BackendInternalClientError as e:
        return json.dumps({"status": "error", "message": f"Error al consultar notificaciones: {e.detail}"})
