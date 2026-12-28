from src.agents.chat.utils import llm as llm_utils


def test_mock_llm_and_embeddings(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "mock")
    llm_utils.get_llm.cache_clear()
    llm_utils.get_embeddings.cache_clear()

    model = llm_utils.get_llm()
    reply = model.invoke("hola")
    assert "[mock-llm]" in reply.content

    embeddings = llm_utils.get_embeddings()
    vec = embeddings.embed_query("test")
    assert len(vec) == 768

    llm_utils.get_llm.cache_clear()
    llm_utils.get_embeddings.cache_clear()
