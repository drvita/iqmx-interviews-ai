import json
from unittest.mock import patch
from contextlib import contextmanager
from src.models import Role, User, Profile
from src.models.user_identity import UserIdentity
from src.agents.candidate.tools.completar_perfil import completar_perfil

@contextmanager
def mock_session_local(session):
    yield session

def test_save_profile_details_tool(db_session):
    # Get or create candidate role
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()

    # Create candidate user
    user = User(
        role_id=role.id,
        full_name="Test Candidate",
        email="test_candidate_tool@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Create user identity
    identity = UserIdentity(
        user_id=user.id,
        provider="telegram",
        provider_user_id="999999"
    )
    db_session.add(identity)
    db_session.commit()

    # Patch SessionLocal to use our transactional test db_session
    with patch("src.agents.candidate.tools.completar_perfil.SessionLocal", lambda: mock_session_local(db_session)):
        # Call the tool function with preferred_language="en"
        res_str = completar_perfil.invoke({
            "birth_date": "1998-04-12",
            "gender": "Masculino",
            "provider": "telegram",
            "provider_user_id": "999999",
            "preferred_language": "en"
        })

    # Assert returned string is serialized user with profile details
    res = json.loads(res_str)
    assert res["profile"] is not None
    assert res["profile"]["birth_date"] == "1998-04-12"
    assert res["profile"]["gender"] == "Masculino"
    assert res["profile"]["preferred_language"] == "en"

    # Query DB directly to verify persistence
    db_session.expire_all()
    profile = db_session.query(Profile).filter_by(user_id=user.id).first()
    assert profile is not None
    assert profile.birth_date.strftime("%Y-%m-%d") == "1998-04-12"
    assert profile.gender == "Masculino"
    assert profile.preferred_language == "en"

    # Patch SessionLocal again for update test
    with patch("src.agents.candidate.tools.completar_perfil.SessionLocal", lambda: mock_session_local(db_session)):
        # Call again with preferred_language="es" to test update
        res_str_2 = completar_perfil.invoke({
            "birth_date": "1998-04-12",
            "gender": "Otro",
            "provider": "telegram",
            "provider_user_id": "999999",
            "preferred_language": "es"
        })

    res_2 = json.loads(res_str_2)
    assert res_2["profile"]["gender"] == "Otro"
    assert res_2["profile"]["preferred_language"] == "es"

    db_session.expire_all()
    profile_updated = db_session.query(Profile).filter_by(user_id=user.id).first()
    assert profile_updated.gender == "Otro"
    assert profile_updated.preferred_language == "es"


from src.agents.candidate.tools.buscar_vacantes import buscar_vacantes
from src.models.candidate_cv import CandidateCV

def test_buscar_vacantes_no_cv(db_session):
    # Get or create candidate role
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()

    # Create candidate user
    user = User(
        role_id=role.id,
        full_name="No CV User",
        email="nocv@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Create user identity
    identity = UserIdentity(
        user_id=user.id,
        provider="telegram",
        provider_user_id="777777"
    )
    db_session.add(identity)
    db_session.commit()

    with patch("src.agents.candidate.tools.buscar_vacantes.SessionLocal", lambda: mock_session_local(db_session)):
        res_str = buscar_vacantes.invoke({
            "provider": "telegram",
            "provider_user_id": "777777"
        })

    res = json.loads(res_str)
    assert "error" in res
    assert "No tienes ningún currículum" in res["error"]


def test_buscar_vacantes_cv_no_embedding(db_session):
    # Get or create candidate role
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()

    # Create candidate user
    user = User(
        role_id=role.id,
        full_name="CV No Embedding User",
        email="cvnoembed@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Create user identity
    identity = UserIdentity(
        user_id=user.id,
        provider="telegram",
        provider_user_id="888888"
    )
    db_session.add(identity)

    # Create CandidateCV with no embedding
    cv = CandidateCV(
        candidate_id=user.id,
        title="My CV",
        summary="CV Summary",
        file_path="/tmp/cv.pdf",
        embedding=None
    )
    db_session.add(cv)
    db_session.commit()

    with patch("src.agents.candidate.tools.buscar_vacantes.SessionLocal", lambda: mock_session_local(db_session)):
        res_str = buscar_vacantes.invoke({
            "provider": "telegram",
            "provider_user_id": "888888"
        })

    res = json.loads(res_str)
    assert "error" in res
    assert "procesando actualmente" in res["error"]
