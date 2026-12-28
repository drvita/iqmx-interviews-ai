import os
from functools import lru_cache
from typing import Any

from dotenv import load_dotenv
from langchain_core.embeddings import Embeddings
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings

load_dotenv()

MODEL_NAME = os.getenv("GOOGLE_MODEL", "gemini-2.5-flash")
TEMPERATURE = float(os.getenv("GOOGLE_TEMPERATURE", "0.2"))


def get_llm_provider() -> str:
    """Returns the configured LLM provider ('gemini' or 'mock')."""
    return os.getenv("LLM_PROVIDER", "gemini").strip().lower()


class MockEmbeddings(Embeddings):
    """Deterministic zero-cost embeddings provider for CI and local tests."""

    def __init__(self, dimension: int = 768):
        self.dimension = dimension

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [[0.0] * self.dimension for _ in texts]

    def embed_query(self, text: str) -> list[float]:
        return [0.0] * self.dimension


@lru_cache(maxsize=1)
def get_llm() -> Any:
    """Returns the singleton instance of the configured LLM ('gemini' or 'mock')."""
    if get_llm_provider() == "mock":
        return GenericFakeChatModel(
            messages=iter(
                [AIMessage(content="[mock-llm] Respuesta simulada para pruebas.") for _ in range(100)]
            )
        )
    return ChatGoogleGenerativeAI(
        model=MODEL_NAME,
        temperature=TEMPERATURE,
    )


@lru_cache(maxsize=1)
def get_embeddings() -> Embeddings:
    """Returns the singleton instance of the configured Embeddings generator."""
    if get_llm_provider() == "mock":
        return MockEmbeddings(dimension=768)
    return GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")


def parse_llm_response(content: Any) -> str:
    """Parses the LLM response content and extracts the clean text message.

    Handles both raw string responses and structured block lists (e.g. Gemini's block format).
    Returns a fallback error message if the content is empty or invalid.
    """
    fallback_message = "Lo siento, tuvimos un problema al procesar tu solicitud. Por favor, inténtalo de nuevo más tarde."

    if not content:
        return fallback_message

    if isinstance(content, str):
        text = content.strip()
    elif isinstance(content, list):
        text_parts = []
        for block in content:
            if isinstance(block, dict) and block.get("type") == "text":
                text_parts.append(block.get("text", ""))
            elif isinstance(block, str):
                text_parts.append(block)
        text = "".join(text_parts).strip()
    else:
        text = str(content).strip()

    if not text:
        return fallback_message

    return text
