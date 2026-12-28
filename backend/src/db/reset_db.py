import os
import sys

# Add the project's root path to sys.path to resolve src imports
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__)))))

from src.db.session import check_connection, engine
from src.models import Base


def reset_db():
    print("Checking database connection...")
    if not check_connection():
        print("Database connection failed. Make sure the Docker database container is running.")
        sys.exit(1)
        
    print("Dropping all database tables...")
    try:
        # 1. Drop the alembic_version table and LangGraph checkpoint tables
        from sqlalchemy import text
        with engine.connect() as connection:
            connection.execute(text("DROP TABLE IF EXISTS alembic_version CASCADE"))
            connection.execute(text("DROP TABLE IF EXISTS checkpoints CASCADE"))
            connection.execute(text("DROP TABLE IF EXISTS checkpoint_blobs CASCADE"))
            connection.execute(text("DROP TABLE IF EXISTS checkpoint_migrations CASCADE"))
            connection.execute(text("DROP TABLE IF EXISTS checkpoint_writes CASCADE"))
            connection.commit()
            
        # 2. Drop all tables registered on Base.metadata
        Base.metadata.drop_all(bind=engine)
        print("All tables dropped successfully!")
    except Exception as e:
        print(f"Error dropping database tables: {e}")
        sys.exit(1)

if __name__ == "__main__":
    reset_db()
