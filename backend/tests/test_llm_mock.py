import pytest
from src.services import llm


def test_mock_llm_provider_responses(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "mock")

    res = llm.generate_next_question("sys", [], "hello")
    assert res.next_question.startswith("[mock-llm]")
    assert res.is_closed is False

    assert llm.transcribe_audio_from_bytes(b"fake") == "[mock-llm] Transcripción simulada."
    assert len(llm.generate_text_embedding("python developer")) == 768
    assert llm.generate_cv_summary(b"%PDF").startswith("Role Title:")
    assert llm.generate_job_profile_summary_for_matching("Backend", "FastAPI").startswith("Role Title: Backend")

    val = llm.validate_and_score_cv(b"%PDF", "Alice", "alice@example.com", None)
    assert val["is_valid"] is True
    assert val["score"] == 85.0

    scr = llm.screen_cv_for_job(b"%PDF", "Backend", "FastAPI")
    assert scr.is_suitable is True


@pytest.mark.asyncio
async def test_mock_llm_streaming(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "mock")
    chunks = [chunk async for chunk in llm.stream_next_question("sys", [], "hi")]
    assert len(chunks) == 1
    assert chunks[0].startswith("[mock-llm]")
