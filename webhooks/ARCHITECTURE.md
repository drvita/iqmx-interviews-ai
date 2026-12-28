# webhooks/ARCHITECTURE.md — Agente Conversacional Diana

> Complementa [../ARCHITECTURE.md](../ARCHITECTURE.md).

## Responsabilidades
- Recepción segura de webhooks de Telegram (`X-Telegram-Bot-Api-Secret-Token` con `hmac.compare_digest`).
- Debouncing asíncrono de mensajes con `RedisDebouncer`.
- Ejecución del grafo conversacional multi-rol en **LangGraph** (`check_identity`, `general_agent`, `candidate_agent`, `interviewer_agent`, `admin_agent`).
- Persistencia exclusiva de **checkpoints conversacionales** (`PostgresSaver`).
- Endpoint interno `DELETE /api/v1/webhooks/internal/delete-thread` (`X-Internal-Secret`) para purgar hilos al desvincular cuenta.

## Eliminación de Modelos Duplicados (`SPEC-001`)
- Los 11 modelos ORM actualmente duplicados en `webhooks/src/models/` serán reemplazados por **`BackendInternalClient`** (`httpx` + `X-Internal-Secret`), dejando a `backend/` como única fuente de verdad del esquema de negocio.

## Fitness Functions
- `ruff check`, `pytest` (con mocks de API interna y LLM).
