import os
import sys

from langgraph.graph import END, START, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition
from src.agents.chat.nodes.admin_agent import admin_agent_node
from src.agents.chat.nodes.candidate_agent import candidate_agent_node
from src.agents.chat.nodes.check_identity import check_identity_node
from src.agents.chat.nodes.general_agent import general_agent_node
from src.agents.chat.nodes.interviewer_agent import interviewer_agent_node
from src.agents.chat.nodes.update_user_state import update_user_state_node
from src.agents.chat.state import AgentState
from src.agents.chat.tools import tools_list
from src.agents.chat.utils.checkpoint import get_checkpointer


def route_by_role(state: AgentState) -> str:
    """
    Conditional router to direct the workflow to the specialized agent
    based on the user's role.
    """
    user = state.get("user")
    if not user:
        return "general_agent"
        
    role_name = user.get("role_name", "")
    if not role_name:
        return "general_agent"
        
    role_clean = role_name.strip().lower()
    if role_clean == "candidate":
        return "candidate_agent"
    elif role_clean == "interviewer":
        return "interviewer_agent"
    elif role_clean == "admin":
        return "admin_agent"
    else:
        return "general_agent"

# --- Build StateGraph ---
builder = StateGraph(AgentState)

# Add Nodes
builder.add_node("check_identity", check_identity_node)
builder.add_node("general_agent", general_agent_node)
builder.add_node("candidate_agent", candidate_agent_node)
builder.add_node("interviewer_agent", interviewer_agent_node)
builder.add_node("admin_agent", admin_agent_node)

# Tool execution nodes
tool_node = ToolNode(tools_list)
builder.add_node("tools", tool_node)
builder.add_node("update_user_state", update_user_state_node)

# Flow Setup
builder.add_edge(START, "check_identity")

# Route by role after identifying the user
builder.add_conditional_edges(
    "check_identity",
    route_by_role,
    {
        "general_agent": "general_agent",
        "candidate_agent": "candidate_agent",
        "interviewer_agent": "interviewer_agent",
        "admin_agent": "admin_agent"
    }
)

# Route to tools or end from any of the agents
builder.add_conditional_edges(
    "general_agent",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

builder.add_conditional_edges(
    "candidate_agent",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

builder.add_conditional_edges(
    "interviewer_agent",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

builder.add_conditional_edges(
    "admin_agent",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

# After tools run, update state and re-route based on the updated user role
builder.add_edge("tools", "update_user_state")
builder.add_conditional_edges(
    "update_user_state",
    route_by_role,
    {
        "general_agent": "general_agent",
        "candidate_agent": "candidate_agent",
        "interviewer_agent": "interviewer_agent",
        "admin_agent": "admin_agent"
    }
)


# --- Compile Graph ---
is_langgraph_server = (
    os.getenv("LANGSERVE_GRAPHS") is not None or
    os.getenv("LANGGRAPH_API") is not None or 
    os.getenv("LANGGRAPH_CLOUD") is not None or
    any(key.startswith("langgraph_api") or key.startswith("langgraph_cli") for key in sys.modules)
)

if is_langgraph_server:
    # Under LangGraph Studio, the platform handles checkpointers natively
    graph = builder.compile()
else:
    # Self-hosted production/development fallback using our checkpoint utility
    checkpointer = None
    try:
        checkpointer = get_checkpointer()
    except Exception as e:
        print(f"Postgres checkpointer initialization failed: {e}. Falling back to MemorySaver.")
        from langgraph.checkpoint.memory import MemorySaver
        checkpointer = MemorySaver()
        
    graph = builder.compile(checkpointer=checkpointer)
