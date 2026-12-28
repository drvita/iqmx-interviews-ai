from typing import Any, Dict, Optional

from langgraph.graph.message import MessagesState


class AgentState(MessagesState):
    provider: str
    provider_user_id: str
    user: Optional[Dict[str, Any]]
