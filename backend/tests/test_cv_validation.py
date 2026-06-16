import pytest
from unittest.mock import patch, MagicMock
from src.services.llm import validate_and_score_cv, process_cv_summary_background
from src.lib.mailer import MailtrapMailer
from src.models.candidate_cv import CandidateCV
from src.models import Role, User

@patch("src.services.llm.genai.Client")
def test_validate_and_score_cv_valid(mock_genai_client_class):
    # Setup mock Client and model generate_content response
    mock_client = MagicMock()
    mock_genai_client_class.return_value = mock_client
    
    mock_response = MagicMock()
    mock_response.text = '{"is_valid": true, "score": 95, "validation_notes": "Excelente CV con coincidencia de datos."}'
    mock_client.models.generate_content.return_value = mock_response

    result = validate_and_score_cv(
        pdf_bytes=b"fake-pdf-content",
        candidate_name="Juan Hernandez",
        candidate_email="juan@example.com",
        candidate_phone="555-1234"
    )

    assert result["is_valid"] is True
    assert result["score"] == 95.0
    assert "Excelente" in result["validation_notes"]
    mock_client.models.generate_content.assert_called_once()

@patch("src.services.llm.genai.Client")
def test_validate_and_score_cv_invalid(mock_genai_client_class):
    mock_client = MagicMock()
    mock_genai_client_class.return_value = mock_client
    
    mock_response = MagicMock()
    mock_response.text = '{"is_valid": false, "score": 20, "validation_notes": "El nombre en el CV no coincide."}'
    mock_client.models.generate_content.return_value = mock_response

    result = validate_and_score_cv(
        pdf_bytes=b"fake-pdf-content",
        candidate_name="Juan Hernandez",
        candidate_email="juan@example.com",
        candidate_phone="555-1234"
    )

    assert result["is_valid"] is False
    assert result["score"] == 20.0
    assert "no coincide" in result["validation_notes"]

@patch("src.lib.mailer.httpx.Client")
def test_send_cv_validation_email(mock_httpx_client_class, monkeypatch):
    monkeypatch.setenv("MAILTRAP_API_TOKEN", "fake-token")
    mock_client = MagicMock()
    mock_httpx_client_class.return_value.__enter__.return_value = mock_client
    
    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock()
    mock_client.post.return_value = mock_response

    mailer = MailtrapMailer()
    success = mailer.send_cv_validation_email(
        to_email="juan@example.com",
        full_name="Juan Hernandez",
        cv_title="CV_Juan.pdf",
        is_valid=True,
        score=95,
        validation_notes="Validado correctamente"
    )

    assert success is True
    mock_client.post.assert_called_once()
    payload = mock_client.post.call_args[1]["json"]
    assert payload["subject"] == "Resultados del procesamiento de tu currículum - VÁLIDO"
    assert "95/100" in payload["text"]


@patch("src.lib.mailer.httpx.Client")
def test_send_cv_validation_email_english(mock_httpx_client_class, monkeypatch):
    monkeypatch.setenv("MAILTRAP_API_TOKEN", "fake-token")
    mock_client = MagicMock()
    mock_httpx_client_class.return_value.__enter__.return_value = mock_client
    
    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock()
    mock_client.post.return_value = mock_response

    mailer = MailtrapMailer()
    success = mailer.send_cv_validation_email(
        to_email="juan@example.com",
        full_name="Juan Hernandez",
        cv_title="CV_Juan.pdf",
        is_valid=True,
        score=95,
        validation_notes="Validated successfully",
        preferred_language="en"
    )

    assert success is True
    mock_client.post.assert_called_once()
    payload = mock_client.post.call_args[1]["json"]
    assert payload["subject"] == "Resume Processing Results - VALID"
    assert "95/100" in payload["text"]

