import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

load_dotenv(".env")
import urllib.parse

db_user = urllib.parse.quote_plus(os.getenv("POSTGRES_USER", "admin"))
db_password = urllib.parse.quote_plus(os.getenv("POSTGRES_PASSWORD", "password123"))
db_host = os.getenv("POSTGRES_HOST", "localhost")
db_port = os.getenv("POSTGRES_PORT", "5432")
db_name = os.getenv("POSTGRES_DB", "ai_interviewer")

DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    f"postgresql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
)

engine = create_engine(DATABASE_URL)
with engine.connect() as conn:
    # Get table names
    tables = conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'")).fetchall()
    print("Tables:", [t[0] for t in tables])
    for table in [t[0] for t in tables]:
        if 'checkpoint' in table:
            cols = conn.execute(text(f"SELECT column_name FROM information_schema.columns WHERE table_name='{table}'")).fetchall()
            print(f"Table {table} columns:", [c[0] for c in cols])
