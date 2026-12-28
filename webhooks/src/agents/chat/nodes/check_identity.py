from typing import Any, Dict, Optional

from src.services.backend_client import BackendInternalClientError, get_backend_client

from ..state import AgentState


def serialize_user(user: Any) -> Optional[Dict[str, Any]]:
    """Normalizes a user dictionary returned by the backend internal API."""
    if not user:
        return None
    if isinstance(user, dict):
        return user
    return None


def check_identity_node(state: AgentState) -> dict:
    """
    Checks if a user identity exists for the given provider and provider_user_id
    by querying the backend internal API.
    """
    provider = state.get("provider")
    provider_user_id = state.get("provider_user_id")

    if not provider or not provider_user_id:
        return {"user": None}

    client = get_backend_client()
    try:
        user = client.get_user_by_identity(
            provider=provider,
            provider_user_id=str(provider_user_id),
        )
        return {"user": user}
    except BackendInternalClientError:
        return {"user": None}
