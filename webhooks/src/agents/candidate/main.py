import os
import sys
from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import ToolNode, tools_condition

from src.agents.candidate.state import AgentState
from src.agents.candidate.nodes.check_identity import check_identity_node
from src.agents.candidate.nodes.agent import diana_agent_node
from src.agents.candidate.nodes.update_user_state import update_user_state_node
from src.agents.candidate.tools import tools_list
from src.agents.candidate.utils.checkpoint import get_checkpointer

# --- Build StateGraph ---
builder = StateGraph(AgentState)

# Add Nodes
builder.add_node("check_identity", check_identity_node)
builder.add_node("agent", diana_agent_node)

# Tool execution nodes
tool_node = ToolNode(tools_list)
builder.add_node("tools", tool_node)
builder.add_node("update_user_state", update_user_state_node)

# Flow Setup
builder.add_edge(START, "check_identity")
builder.add_edge("check_identity", "agent")

# Conditional edges after LLM run (goes to tools or ends)
builder.add_conditional_edges(
    "agent",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

# After tools run, update state and re-route to agent for a textual response
builder.add_edge("tools", "update_user_state")
builder.add_edge("update_user_state", "agent")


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
