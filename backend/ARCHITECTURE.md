# backend/ARCHITECTURE.md — Core API (Único Dueño de Datos)

> Complementa [../ARCHITECTURE.md](../ARCHITECTURE.md).

## Responsabilidades
- Único servicio autorizado para gestionar **tablas de negocio** y ejecutar migraciones **Alembic** (`pgvector`).
- Expone API v1 para `frontend/` y **endpoints internos** (`/api/v1/internal/*`, protegidos con `X-Internal-Secret`) para `webhooks/`.
- Centraliza `StorageService` (Local / S3), `TranscriptionService` (Gemini / Whisper), `TTSService` (`edge-tts`) y `LLMProvider` (Gemini / Mock).

## Estructura Objetivo
```text
backend/src/
├── api/v1/endpoints/   # auth, user, partner, job_profile, interview, internal, health
├── services/           # interviewer, skills, storage, transcription, tts, llm (real/mock)
├── crud/               # Acceso a datos desacoplado de las rutas
├── models/             # Unica fuente de verdad SQLAlchemy 2.0 + pgvector
├── schemas/            # DTOs Pydantic v2
└── core/               # config (startup guard produccion), security
```

## Reglas Clave
- Cero escritura/borrado directo a disco fuera de `StorageService`.
- Todas las migraciones con `alembic revision --autogenerate` y `upgrade`/`downgrade` reversibles.
- Fitness Functions: `ruff check`, `lint-imports` (`api -> services -> crud -> models`), `LLM_PROVIDER=mock pytest`.
