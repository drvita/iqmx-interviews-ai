import json
from unittest.mock import MagicMock, patch

from src.agents.chat.nodes.check_identity import check_identity_node
from src.agents.chat.tools.buscar_vacantes import buscar_vacantes
from src.agents.chat.tools.completar_perfil import completar_perfil
from src.agents.chat.tools.consultar_informacion_empresa import consultar_informacion_empresa
from src.agents.chat.tools.generar_url_acceso import generar_url_acceso
from src.agents.chat.tools.listar_vacantes_entrevistador import listar_vacantes_entrevistador
from src.agents.chat.tools.obtener_notificaciones import obtener_notificaciones
from src.agents.chat.tools.obtener_url_portal import obtener_url_portal
from src.agents.chat.tools.registrarse_candidato import registrarse_candidato
from src.agents.chat.tools.registrarse_entrevistador import registrarse_entrevistador
from src.agents.chat.tools.vincular_cuenta_admin import vincular_cuenta_admin
from src.agents.chat.tools.vincular_cuenta_existente import vincular_cuenta_existente
from src.services.backend_client import BackendInternalClientError


def test_check_identity_node_found():
    mock_client = MagicMock()
    mock_client.get_user_by_identity.return_value = {"id": 1, "email": "alice@example.com"}

    with patch("src.agents.chat.nodes.check_identity.get_backend_client", return_value=mock_client):
        result = check_identity_node({"provider": "telegram", "provider_user_id": "12345"})

    assert result["user"]["email"] == "alice@example.com"
    mock_client.get_user_by_identity.assert_called_once_with(
        provider="telegram", provider_user_id="12345"
    )


def test_check_identity_node_error_returns_none():
    mock_client = MagicMock()
    mock_client.get_user_by_identity.side_effect = BackendInternalClientError(503, "down")

    with patch("src.agents.chat.nodes.check_identity.get_backend_client", return_value=mock_client):
        result = check_identity_node({"provider": "telegram", "provider_user_id": "12345"})

    assert result == {"user": None}


def test_save_profile_details_tool():
    mock_client = MagicMock()
    mock_client.complete_profile.return_value = {
        "id": 1,
        "profile": {
            "birth_date": "1998-04-12",
            "gender": "male",
            "preferred_language": "en",
        },
    }

    with patch("src.agents.chat.tools.completar_perfil.get_backend_client", return_value=mock_client):
        res_str = completar_perfil.invoke(
            {
                "birth_date": "1998-04-12",
                "gender": "Masculino",
                "provider": "telegram",
                "provider_user_id": "999999",
                "preferred_language": "en",
            }
        )

    res = json.loads(res_str)
    assert res["profile"]["birth_date"] == "1998-04-12"
    assert res["profile"]["gender"] == "male"
    assert res["profile"]["preferred_language"] == "en"


def test_buscar_vacantes_no_cv():
    mock_client = MagicMock()
    mock_client.match_job_profiles.return_value = {
        "error": "No tienes ningún currículum (CV) registrado."
    }

    with patch("src.agents.chat.tools.buscar_vacantes.get_backend_client", return_value=mock_client):
        res_str = buscar_vacantes.invoke({"provider": "telegram", "provider_user_id": "777777"})

    res = json.loads(res_str)
    assert "No tienes ningún currículum" in res["error"]


def test_buscar_vacantes_cv_no_embedding():
    mock_client = MagicMock()
    mock_client.match_job_profiles.return_value = {
        "error": "Tu currículum (CV) se está procesando actualmente."
    }

    with patch("src.agents.chat.tools.buscar_vacantes.get_backend_client", return_value=mock_client):
        res_str = buscar_vacantes.invoke({"provider": "telegram", "provider_user_id": "888888"})

    res = json.loads(res_str)
    assert "procesando actualmente" in res["error"]


def test_registrarse_candidato_tool():
    mock_client = MagicMock()
    mock_client.register_candidate.return_value = {
        "status": "registered",
        "user": {"id": 10, "email": "cand@example.com", "role_name": "Candidate"},
        "password_sent_to_email": True,
    }

    with patch("src.agents.chat.tools.registrarse_candidato.get_backend_client", return_value=mock_client):
        res_str = registrarse_candidato.invoke(
            {
                "full_name": "Test Candidate",
                "email": "cand@example.com",
                "phone": "5511223344",
                "provider": "telegram",
                "provider_user_id": "333444",
            }
        )

    res = json.loads(res_str)
    assert res["status"] == "registered"
    assert res["user"]["email"] == "cand@example.com"


def test_registrarse_entrevistador_tool():
    mock_client = MagicMock()
    mock_client.register_interviewer.return_value = {
        "status": "registered",
        "user": {
            "id": 20,
            "full_name": "Recruiter One",
            "email": "recruiter@example.com",
            "role_name": "Interviewer",
            "partner": {"id": 5, "name": "Acme Corp"},
        },
        "password_sent_to_email": False,
    }

    with patch("src.agents.chat.tools.registrarse_entrevistador.get_backend_client", return_value=mock_client):
        res_str = registrarse_entrevistador.invoke(
            {
                "full_name": "Recruiter One",
                "email": "recruiter@example.com",
                "phone": "5512345678",
                "company_name": "Acme Corp",
                "provider": "telegram",
                "provider_user_id": "111222",
            }
        )

    res = json.loads(res_str)
    assert res["user"]["role_name"] == "Interviewer"
    assert res["user"]["partner"]["name"] == "Acme Corp"


def test_vincular_cuenta_existente_tool():
    mock_client = MagicMock()
    mock_client.link_identity.return_value = {
        "status": "linked",
        "user": {
            "email": "existing_user@example.com",
            "identities": [{"provider": "telegram", "provider_user_id": "123456789"}],
        },
    }

    with patch("src.agents.chat.tools.vincular_cuenta_existente.get_backend_client", return_value=mock_client):
        res_str = vincular_cuenta_existente.invoke(
            {
                "email": "existing_user@example.com",
                "provider": "telegram",
                "provider_user_id": "123456789",
            }
        )

    res = json.loads(res_str)
    assert res["status"] == "linked"
    assert res["user"]["email"] == "existing_user@example.com"


def test_listar_vacantes_entrevistador_tool():
    mock_client = MagicMock()
    mock_client.list_job_profiles_by_interviewer.return_value = [
        {
            "id": 1,
            "title": "Software Engineer",
            "is_active": True,
            "view_url": "http://localhost:3000/job-profile/abc",
            "edit_url": "http://localhost:3000/interviewer/profiles",
        }
    ]

    with patch("src.agents.chat.tools.listar_vacantes_entrevistador.get_backend_client", return_value=mock_client):
        res_str = listar_vacantes_entrevistador.invoke(
            {"provider": "telegram", "provider_user_id": "888111"}
        )

    res = json.loads(res_str)
    assert isinstance(res, list)
    assert res[0]["title"] == "Software Engineer"


def test_vincular_cuenta_admin_tool():
    mock_client = MagicMock()
    mock_client.link_admin.return_value = {
        "status": "linked",
        "message": "¡Vinculación exitosa!",
        "user": {"email": "admin_tool@example.com"},
    }

    with patch("src.agents.chat.tools.vincular_cuenta_admin.get_backend_client", return_value=mock_client):
        res_str = vincular_cuenta_admin.invoke(
            {
                "email": "admin_tool@example.com",
                "code": "ABCDE",
                "provider": "telegram",
                "provider_user_id": "999222",
            }
        )

    res = json.loads(res_str)
    assert res["status"] == "linked"
    assert res["user"]["email"] == "admin_tool@example.com"


def test_generar_url_acceso_tool():
    mock_client = MagicMock()
    mock_client.create_magic_link.return_value = {
        "url": "http://localhost:3000/auth/magic?token=test-token",
        "token": "test-token",
    }

    with patch("src.agents.chat.tools.generar_url_acceso.get_backend_client", return_value=mock_client):
        res = generar_url_acceso.invoke(
            {"provider": "telegram", "provider_user_id": "12345"}
        )

    assert "http://localhost:3000/auth/magic?token=test-token" in res


def test_obtener_notificaciones_tool():
    mock_client = MagicMock()
    mock_client.get_interview_notifications.return_value = [
        {"interview_id": 1, "job_title": "Backend Engineer", "status": "scheduled"}
    ]

    with patch("src.agents.chat.tools.obtener_notificaciones.get_backend_client", return_value=mock_client):
        res_str = obtener_notificaciones.invoke({"email": "alice@example.com"})

    res = json.loads(res_str)
    assert res[0]["job_title"] == "Backend Engineer"


def test_consultar_informacion_empresa_tool():
    res_invalid = consultar_informacion_empresa.invoke({"seccion": "invalid-section"})
    assert "no es válida" in res_invalid

    class MockResponse:
        status_code = 200
        text = (
            "<html><body><h1>Sobre Nosotros</h1><p>Esta es la información corporativa mock de la empresa. "
            "Tiene más de cien caracteres de longitud para pasar la validación de longitud mínima de la "
            "herramienta de consulta corporativa y asegurar que el scraping fue exitoso.</p></body></html>"
        )

    with patch("httpx.Client.get", return_value=MockResponse()):
        res_mock = consultar_informacion_empresa.invoke({"seccion": "about-us"})
        assert "información corporativa mock" in res_mock


def test_obtener_url_portal_tool():
    res_unknown = obtener_url_portal.invoke({"destino": "unknown_path"})
    assert "no encontrado" in res_unknown


def test_backend_internal_client_sends_secret_and_raises_on_403():
    import pytest
    from src.services.backend_client import BackendInternalClient

    client = BackendInternalClient(base_url="http://backend:8000", secret="my-secret", max_retries=0)
    mock_response = MagicMock()
    mock_response.status_code = 403
    mock_response.json.return_value = {"detail": "Forbidden"}

    with patch("httpx.Client.request", return_value=mock_response) as mock_req:
        with pytest.raises(BackendInternalClientError) as exc_info:
            client.get_user_by_identity("telegram", "123")

    assert exc_info.value.status_code == 403
    assert mock_req.call_args.kwargs["headers"]["X-Internal-Secret"] == "my-secret"
