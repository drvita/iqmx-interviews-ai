from typing import Optional, Dict, Any
from langgraph.graph.message import MessagesState

class AgentState(MessagesState):
    provider: str
    provider_user_id: str
    user: Optional[Dict[str, Any]]
