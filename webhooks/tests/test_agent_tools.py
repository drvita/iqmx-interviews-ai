import json
from unittest.mock import patch
from contextlib import contextmanager
from src.models import Role, User, Profile, JobProfile, Partner
from src.models.user_identity import UserIdentity
from src.agents.chat.tools.completar_perfil import completar_perfil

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
    with patch("src.agents.chat.tools.completar_perfil.SessionLocal", lambda: mock_session_local(db_session)):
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
    assert res["profile"]["gender"] == "male"
    assert res["profile"]["preferred_language"] == "en"

    # Query DB directly to verify persistence
    db_session.expire_all()
    profile = db_session.query(Profile).filter_by(user_id=user.id).first()
    assert profile is not None
    assert profile.birth_date.strftime("%Y-%m-%d") == "1998-04-12"
    assert profile.gender == "male"
    assert profile.preferred_language == "en"

    # Patch SessionLocal again for update test
    with patch("src.agents.chat.tools.completar_perfil.SessionLocal", lambda: mock_session_local(db_session)):
        # Call again with preferred_language="es" to test update
        res_str_2 = completar_perfil.invoke({
            "birth_date": "1998-04-12",
            "gender": "Otro",
            "provider": "telegram",
            "provider_user_id": "999999",
            "preferred_language": "es"
        })

    res_2 = json.loads(res_str_2)
    assert res_2["profile"]["gender"] == "other"
    assert res_2["profile"]["preferred_language"] == "es"

    db_session.expire_all()
    profile_updated = db_session.query(Profile).filter_by(user_id=user.id).first()
    assert profile_updated.gender == "other"
    assert profile_updated.preferred_language == "es"


from src.agents.chat.tools.buscar_vacantes import buscar_vacantes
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

    with patch("src.agents.chat.tools.buscar_vacantes.SessionLocal", lambda: mock_session_local(db_session)):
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

    with patch("src.agents.chat.tools.buscar_vacantes.SessionLocal", lambda: mock_session_local(db_session)):
        res_str = buscar_vacantes.invoke({
            "provider": "telegram",
            "provider_user_id": "888888"
        })

    res = json.loads(res_str)
    assert "error" in res
    assert "procesando actualmente" in res["error"]


from src.agents.chat.tools.registrarse_entrevistador import registrarse_entrevistador
from src.models.partner import Partner

def test_registrarse_entrevistador_tool(db_session):
    # Get or create interviewer role
    role = db_session.query(Role).filter(Role.name.ilike("interviewer")).first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer Role")
        db_session.add(role)
        db_session.commit()

    # 1. Run registration tool (creates partner and user)
    with patch("src.agents.chat.tools.registrarse_entrevistador.SessionLocal", lambda: mock_session_local(db_session)):
        res_str = registrarse_entrevistador.invoke({
            "full_name": "Salvador Gonzalez Galindo",
            "email": "salvador@iqissmexico.com",
            "phone": "5512345678",
            "company_name": "IQISSMexico",
            "provider": "telegram",
            "provider_user_id": "111222"
        })

    res = json.loads(res_str)
    assert res["user"]["full_name"] == "Salvador Gonzalez Galindo"
    assert res["user"]["email"] == "salvador@iqissmexico.com"
    assert res["user"]["phone"] == "5512345678"
    assert res["user"]["role_name"] == "Interviewer"
    assert res["user"]["partner"] is not None
    assert res["user"]["partner"]["name"] == "IQISSMexico"

    # Query DB directly to verify persistence of Partner and User
    db_session.expire_all()
    partner = db_session.query(Partner).filter(Partner.name == "IQISSMexico").first()
    assert partner is not None
    assert partner.is_active is True

    user = db_session.query(User).filter(User.email == "salvador@iqissmexico.com").first()
    assert user is not None
    assert user.partner_id == partner.id
    assert user.role.name == "Interviewer"

    # 2. Test registration with existing user identity and same partner
    with patch("src.agents.chat.tools.registrarse_entrevistador.SessionLocal", lambda: mock_session_local(db_session)):
        res_str_2 = registrarse_entrevistador.invoke({
            "full_name": "Salvador Gonzalez Galindo",
            "email": "salvador@iqissmexico.com",
            "phone": "5512345678",
            "company_name": "IQISSMexico",
            "provider": "telegram",
            "provider_user_id": "111222"
        })

    res_2 = json.loads(res_str_2)
    assert res_2["user"]["id"] == res["user"]["id"]
    assert res_2["user"]["partner"]["id"] == res["user"]["partner"]["id"]


from src.agents.chat.tools.consultar_informacion_empresa import consultar_informacion_empresa

def test_consultar_informacion_empresa_tool():
    # 1. Test fallback behavior (no network / default)
    res_about = consultar_informacion_empresa.invoke({"seccion": "about-us"})
    assert "IQISSMexico" in res_about
    assert "314 156 0219" in res_about

    res_terms = consultar_informacion_empresa.invoke({"seccion": "terms"})
    assert "Términos y Condiciones" in res_terms or "Terms & Conditions" in res_terms or "Terms &amp; Conditions" in res_terms

    res_privacy = consultar_informacion_empresa.invoke({"seccion": "privacy"})
    assert "Aviso de Privacidad" in res_privacy or "Privacy Policy" in res_privacy or "Privacy Notice" in res_privacy

    # 2. Test invalid section validation
    res_invalid = consultar_informacion_empresa.invoke({"seccion": "invalid-section"})
    assert "no es válida" in res_invalid

    # 3. Test mock HTTP success
    class MockResponse:
        status_code = 200
        text = ("<html><body><h1>Sobre Nosotros</h1><p>Esta es la información corporativa mock de la empresa. "
                "Tiene más de cien caracteres de longitud para pasar la validación de longitud mínima de la "
                "herramienta de consulta corporativa de IQISSMexico y asegurar que el scraping fue exitoso.</p></body></html>")

    with patch("httpx.Client.get", return_value=MockResponse()):
        res_mock = consultar_informacion_empresa.invoke({"seccion": "about-us"})
        assert "información corporativa mock" in res_mock


from src.agents.chat.tools.obtener_url_portal import obtener_url_portal

def test_obtener_url_portal_tool():
    # Test valid mappings
    assert obtener_url_portal.invoke({"destino": "login"}) == "https://interview.iqissmexico.com/auth/login"
    assert obtener_url_portal.invoke({"destino": "registro"}) == "https://interview.iqissmexico.com/auth/create"
    assert obtener_url_portal.invoke({"destino": "inicio"}) == "https://interview.iqissmexico.com/"
    assert obtener_url_portal.invoke({"destino": "terms"}) == "https://interview.iqissmexico.com/terms"
    
    # Test case insensitivity and substring matching
    assert obtener_url_portal.invoke({"destino": "  Iniciar_Sesion  "}) == "https://interview.iqissmexico.com/auth/login"
    assert obtener_url_portal.invoke({"destino": "crear_cuenta"}) == "https://interview.iqissmexico.com/auth/create"
    
    # Test fallback instructions for unknown destinations
    res_unknown = obtener_url_portal.invoke({"destino": "unknown_path"})
    assert "no encontrado" in res_unknown
    assert "login" in res_unknown
    assert "registro" in res_unknown


from src.agents.chat.tools.vincular_cuenta_existente import vincular_cuenta_existente

def test_vincular_cuenta_existente_tool(db_session):
    # Get or create candidate role
    role = db_session.query(Role).filter(Role.name == "Candidate").first()
    if not role:
        role = Role(name="Candidate", description="Candidate role")
        db_session.add(role)
        db_session.commit()

    # Create user
    user = User(
        role_id=role.id,
        full_name="Existing User",
        email="existing_user@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Link existing user via tool
    with patch("src.agents.chat.tools.vincular_cuenta_existente.SessionLocal", lambda: mock_session_local(db_session)):
        res_str = vincular_cuenta_existente.invoke({
            "email": "existing_user@example.com",
            "provider": "telegram",
            "provider_user_id": "123456789"
        })

    res = json.loads(res_str)
    assert res["status"] == "linked"
    assert res["user"]["email"] == "existing_user@example.com"
    assert len(res["user"]["identities"]) == 1
    assert res["user"]["identities"][0]["provider"] == "telegram"
    assert res["user"]["identities"][0]["provider_user_id"] == "123456789"

    # Try linking a non-existent email
    with patch("src.agents.chat.tools.vincular_cuenta_existente.SessionLocal", lambda: mock_session_local(db_session)):
        res_str_missing = vincular_cuenta_existente.invoke({
            "email": "missing@example.com",
            "provider": "telegram",
            "provider_user_id": "123456789"
        })

    res_missing = json.loads(res_str_missing)
    assert res_missing["status"] == "error"
    assert "no está registrado" in res_missing["message"]


from src.agents.chat.tools.listar_vacantes_entrevistador import listar_vacantes_entrevistador

def test_listar_vacantes_entrevistador_tool(db_session):
    # Get or create interviewer role
    role = db_session.query(Role).filter(Role.name.ilike("interviewer")).first()
    if not role:
        role = Role(name="Interviewer", description="Interviewer Role")
        db_session.add(role)
        db_session.commit()

    # Create partner
    partner = Partner(name="Recruitment Corp", is_active=True)
    db_session.add(partner)
    db_session.commit()

    # Create interviewer user
    user = User(
        role_id=role.id,
        partner_id=partner.id,
        full_name="Recruiter One",
        email="recruiter@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()

    # Create user identity
    identity = UserIdentity(
        user_id=user.id,
        provider="telegram",
        provider_user_id="888111"
    )
    db_session.add(identity)
    db_session.commit()

    # Create job profiles
    job_profile_1 = JobProfile(
        partner_id=partner.id,
        title="Software Engineer",
        system_prompt="Test Prompt",
        is_active=True
    )
    job_profile_2 = JobProfile(
        partner_id=partner.id,
        title="Product Manager",
        system_prompt="Test Prompt 2",
        is_active=False
    )
    db_session.add(job_profile_1)
    db_session.add(job_profile_2)
    db_session.commit()

    # Invoke tool
    with patch("src.agents.chat.tools.listar_vacantes_entrevistador.SessionLocal", lambda: mock_session_local(db_session)):
        res_str = listar_vacantes_entrevistador.invoke({
            "provider": "telegram",
            "provider_user_id": "888111"
        })

    res = json.loads(res_str)
    assert isinstance(res, list)
    assert len(res) == 2
    
    titles = [item["title"] for item in res]
    assert "Software Engineer" in titles
    assert "Product Manager" in titles
    
    # Verify view_url contains the uuid
    item_se = next(item for item in res if item["title"] == "Software Engineer")
    assert "job-profile/" in item_se["view_url"]
    assert "interviewer/profiles" in item_se["edit_url"]


from src.agents.chat.tools.vincular_cuenta_admin import vincular_cuenta_admin
from unittest.mock import MagicMock

def test_vincular_cuenta_admin_tool(db_session):
    # 1. Setup Admin role and user
    role_admin = db_session.query(Role).filter(Role.name == "Admin").first()
    if not role_admin:
        role_admin = Role(name="Admin", description="Admin role")
        db_session.add(role_admin)
        db_session.commit()

    admin_user = User(
        role_id=role_admin.id,
        full_name="Admin Tool Test",
        email="admin_tool@example.com",
        password_hash="mock_hash",
        is_active=True
    )
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    # Mock Redis client instance
    mock_redis = MagicMock()
    
    # Mocking Redis:
    # 1. get(f"telegram_link:user:{user_id}") -> "ABCDE"
    # 2. get(f"telegram_link:code:ABCDE") -> '{"user_id": ..., "attempts": 3}'
    # 3. ttl(f"telegram_link:code:ABCDE") -> 900
    mock_redis.get.side_effect = lambda k: (
        "ABCDE" if f"user:{admin_user.id}" in k 
        else '{"user_id": 999, "email": "admin_tool@example.com", "attempts": 3}' if "code:ABCDE" in k 
        else None
    )
    mock_redis.ttl.return_value = 900

    # Test Case 1: Link success (Code matches)
    with patch("src.agents.chat.tools.vincular_cuenta_admin.Redis", return_value=mock_redis):
        with patch("src.agents.chat.tools.vincular_cuenta_admin.SessionLocal", lambda: mock_session_local(db_session)):
            res_str = vincular_cuenta_admin.invoke({
                "email": "admin_tool@example.com",
                "code": "ABCDE",
                "provider": "telegram",
                "provider_user_id": "999222"
            })
            
    res = json.loads(res_str)
    assert res["status"] == "linked"
    assert "viculación exitosa" in res["message"].lower() or "vinculación exitosa" in res["message"].lower()
    assert res["user"]["email"] == "admin_tool@example.com"
    
    # Verify DB reflects the new identity
    db_session.expire_all()
    identity = db_session.query(UserIdentity).filter_by(
        user_id=admin_user.id,
        provider="telegram"
    ).first()
    assert identity is not None
    assert identity.provider_user_id == "999222"

    # Test Case 2: Code mismatch (attempts decrement)
    # Re-mock to return 3 attempts remaining
    mock_redis_fail = MagicMock()
    mock_redis_fail.get.side_effect = lambda k: (
        "ABCDE" if f"user:{admin_user.id}" in k 
        else '{"user_id": 999, "email": "admin_tool@example.com", "attempts": 3}' if "code:ABCDE" in k 
        else None
    )
    mock_redis_fail.ttl.return_value = 900
    
    # We clean the previous identity from DB to avoid collision error
    db_session.delete(identity)
    db_session.commit()

    with patch("src.agents.chat.tools.vincular_cuenta_admin.Redis", return_value=mock_redis_fail):
        with patch("src.agents.chat.tools.vincular_cuenta_admin.SessionLocal", lambda: mock_session_local(db_session)):
            res_fail_str = vincular_cuenta_admin.invoke({
                "email": "admin_tool@example.com",
                "code": "WRONG",  # Wrong code
                "provider": "telegram",
                "provider_user_id": "999222"
            })
            
    res_fail = json.loads(res_fail_str)
    assert res_fail["status"] == "error"
    assert "incorrecto" in res_fail["message"].lower()
    assert "quedan 2 intentos" in res_fail["message"].lower()
    mock_redis_fail.setex.assert_called()  # Verifies updated attempts were saved back to Redis







