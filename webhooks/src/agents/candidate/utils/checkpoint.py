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
    # Import inside block to prevent import errors in local environments without postgres deps
        
    db_url = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URI")
    if not db_url:
        raise ValueError(
             "DATABASE_URL or POSTGRES_URI environment variable is required when DATABASE_TYPE=postgres."
        )
            
    # Create a connection pool for Postgres
    pool = ConnectionPool(conninfo=db_url, max_size=10, kwargs={"autocommit": True})
    saver = PostgresSaver(pool)
    saver.setup()
            
    return saver
