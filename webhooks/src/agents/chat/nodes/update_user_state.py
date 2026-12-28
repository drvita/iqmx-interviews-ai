import json

from langchain_core.messages import ToolMessage

from ..state import AgentState


def update_user_state_node(state: AgentState) -> dict:
    """
    Listens to tool outputs. If registration or profile complete tools executed successfully,
    updates the state's user dictionary.
    """
    messages = state.get("messages", [])
    if not messages:
        return {}
        
    last_msg = messages[-1]
    if isinstance(last_msg, ToolMessage) and last_msg.name in ("registrarse_candidato", "registrarse_entrevistador", "completar_perfil", "vincular_cuenta_existente", "vincular_cuenta_admin"):
        try:
            user_data = json.loads(last_msg.content)
            if user_data:
                if last_msg.name in ("registrarse_candidato", "registrarse_entrevistador", "vincular_cuenta_existente", "vincular_cuenta_admin") and "user" in user_data:
                    return {"user": user_data["user"]}
                return {"user": user_data}
        except Exception:
            pass
            
    return {}
