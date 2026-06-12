import os
import sqlite3
from pathlib import Path
from typing import Any
from langgraph.checkpoint.postgres import PostgresSaver
from psycopg_pool import ConnectionPool

def get_checkpointer() -> Any:
    """Returns the checkpointer configured for LangGraph state persistence.
    
    Uses SQLiteSaver for local development by default, but is structured
    to allow easily switching to PostgreSQL (PostgresSaver) in production.
    """
    from src.db.session import DATABASE_URL
            
    # Create a connection pool for Postgres
    pool = ConnectionPool(conninfo=DATABASE_URL, max_size=10, kwargs={"autocommit": True})
    saver = PostgresSaver(pool)
    saver.setup()
            
    return saver
