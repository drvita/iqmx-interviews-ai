import os

from dotenv import load_dotenv

load_dotenv()

import urllib.parse

from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

# Construct dynamic database URL fallback from individual env vars if DATABASE_URL is not set
db_user = urllib.parse.quote_plus(os.getenv("POSTGRES_USER", "admin"))
db_password = urllib.parse.quote_plus(os.getenv("POSTGRES_PASSWORD", "password123"))
db_host = os.getenv("POSTGRES_HOST", "localhost")
db_port = os.getenv("POSTGRES_PORT", "5432")
db_name = os.getenv("POSTGRES_DB", "ai_interviewer")

DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    f"postgresql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
)

# Create SQLAlchemy engine with resilient connection pooling parameters
engine = create_engine(
    DATABASE_URL,
    pool_size=20,
    max_overflow=10,
    pool_recycle=3600,
    pool_pre_ping=True
)

# Create sessionmaker
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Declarative base class for models
Base = declarative_base()


def get_db():
    """
    Dependency to get a DB session.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def check_connection():
    """
    Simple function to check if the database connection is working.
    """
    try:
        # Try to execute a simple query
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except Exception as e:
        print(f"Database connection failed: {e}")
        return False
