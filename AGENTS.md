# AGENTS.md — TalentFlow AI (`interview-agent`)

- Dirígete al usuario como **Ingeniero**.
- Apégate a buenas prácticas de ingeniería salvo indicación explícita en contrario.

## Fuente de Verdad y Protocolo
- Arquitectura global (Service-Based): [ARCHITECTURE.md](ARCHITECTURE.md)
- Contratos por servicio: [backend/ARCHITECTURE.md](backend/ARCHITECTURE.md) · [webhooks/ARCHITECTURE.md](webhooks/ARCHITECTURE.md) · [frontend/ARCHITECTURE.md](frontend/ARCHITECTURE.md)
- Protocolo de trabajo y triage: [.agents/rules/harness-protocol.md](.agents/rules/harness-protocol.md)
- Memoria operativa (ignorada en Git): `02-docs/INDEX.md`

## Entornos de Ejecución
- **Local:** `docker compose -f docker-compose.local.yml up --build -d`
- **Producción (Coolify/VPS):** `docker compose up --build -d`

## Reglas Clave
- `backend/` es el **único dueño** de las tablas de negocio y migraciones Alembic.
- En `backend/`, toda persistencia de archivos pasa por `StorageService` (Local / S3).
- En `frontend/`, toda llamada de red pasa por `lib/request.ts` y Server Actions.
- Nunca subas `02-docs/`, `.env*` ni `backend/media/`.
