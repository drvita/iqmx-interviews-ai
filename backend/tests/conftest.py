import os
import sys

# Force local storage provider for all tests to prevent upload contamination to S3
os.environ["STORAGE_PROVIDER"] = "local"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

# Ensure backend/src is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../src')))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.db.session import Base
import src.models  # Import models package to register them with Base

# In-memory SQLite database URL for fast unit testing
TEST_DATABASE_URL = "sqlite:///:memory:"

@pytest.fixture(scope="session")
def db_engine():
    """
    Creates an in-memory SQLite database engine for testing.
    Creates all tables at the start of the session and drops them at the end.
    """
    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False}  # Needed only for SQLite
    )
    
    # Enable foreign key support for SQLite
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)

@pytest.fixture(scope="function")
def db_session(db_engine):
    """
    Yields a database session nested inside a transaction.
    Every test will run in its own transaction, which is rolled back at completion,
    ensuring a pristine database state for every single test.
    """
    connection = db_engine.connect()
    transaction = connection.begin()
    
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=connection)
    session = SessionLocal()
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()

@pytest.fixture(scope="function")
def client(db_session):
    """
    Yields a TestClient that overrides get_db dependency
    to use the test transaction database session.
    """
    from src.main import app
    from src.db.session import get_db

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def auth_client(client, db_session):
    """
    Yields a TestClient that overrides get_current_user to bypass JWT validation
    and authenticate requests automatically with a mock Admin user.
    """
    from src.main import app
    from src.api.deps import get_current_user
    from src.models import Role, User

    role = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role:
        role = Role(name="Admin", description="Administrator role")
        db_session.add(role)
        db_session.commit()
        db_session.refresh(role)

    user = db_session.query(User).filter(User.email == "admin@example.com").first()
    if not user:
        user = User(
            role_id=role.id,
            full_name="Admin Test User",
            email="admin@example.com",
            password_hash="mocked_hash",
            is_active=True
        )
        db_session.add(user)
        db_session.commit()
        db_session.refresh(user)

    def override_get_current_user():
        return user

    app.dependency_overrides[get_current_user] = override_get_current_user
    yield client
    if get_current_user in app.dependency_overrides:
        del app.dependency_overrides[get_current_user]

