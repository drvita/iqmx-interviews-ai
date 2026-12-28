# TalentFlow AI — Multi-Role AI Interview Platform

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-0F766E.svg)](LICENSE)

**TalentFlow AI** is an open-source, multi-role recruiting and technical interview platform built with a **Service-Based Architecture**. It automates candidate screening end-to-end—combining semantic CV-to-vacancy matching (`pgvector`), a multi-role web portal, real-time voice/text assessments, and a conversational Telegram agent (**Diana**) powered by LangGraph.

## Why It Matters

Manual candidate screening is slow, inconsistent, and hard to scale across multiple hiring pipelines. TalentFlow AI lets recruiting teams standardize first-round evaluations, rank applicants semantically against job requirements, and give candidates a guided conversational experience across web and Telegram—with strict production guardrails.

## Key Capabilities

- **Multi-Role Web Portal (`Admin`, `Interviewer`, `Candidate`):** Role-scoped workflows for vacancy management, candidate tracking, and assessment review.
- **Semantic Matching (`pgvector`):** Vector similarity matching between candidate CVs and job descriptions stored in PostgreSQL.
- **Conversational Agent (Diana):** Isolated FastAPI + LangGraph agent service with persistent `PostgresSaver` checkpoints and `RedisDebouncer` for Telegram webhooks.
- **Real-Time Voice & Text Assessments:** WebSocket-backed interview flows with a mock LLM mode (`LLM_PROVIDER=mock`) for zero-cost local evaluation.
- **Production Safety Guards:** Fail-fast startup checks enforce strong secrets, strict CORS (no `*`), Telegram webhook validation, and S3 credentials when `APP_ENV=production`.

---

## Architecture Overview

See [ARCHITECTURE.md](ARCHITECTURE.md) for C4 diagrams, sequence flows, quality trade-offs, and service contracts:

- [`backend/`](backend/ARCHITECTURE.md) — Core REST API (FastAPI, SQLAlchemy 2.0, Alembic, `pgvector`, `StorageService` Local/S3). **Single source of truth** for business tables and migrations. Port `8000`.
- [`webhooks/`](webhooks/ARCHITECTURE.md) — Conversational agent **Diana** (FastAPI, LangGraph, `PostgresSaver` checkpoints, `RedisDebouncer`). Consumes `backend/` exclusively via `BackendInternalClient` (`X-Internal-Secret`). Port `8002`.
- [`frontend/`](frontend/ARCHITECTURE.md) — Multi-role web application (Next.js 16, React 19, TypeScript, Tailwind CSS v4, `server.js` WebSocket proxy). Port `3000`.

---

## Local Quickstart

```bash
cp .env.example .env
# Fill in your secrets (or set LLM_PROVIDER=mock for quota-free local testing)
docker compose -f docker-compose.local.yml up --build -d
```

Healthchecks:
```bash
curl -sf http://localhost:8000/api/health
curl -sf http://localhost:8002/api/health
```

---

## Production Deployment (Coolify / VPS)

```bash
# Configure all required variables from .env.example in Coolify / host environment
docker compose -f docker-compose.yml up --build -d
```

Production startup guards automatically halt startup when `APP_ENV=production` if:
- `JWT_SECRET`, `INTERNAL_API_SECRET`, or `MAGIC_LINK_SECRET` are missing or use insecure defaults.
- `TELEGRAM_WEBHOOK_SECRET` or `BACKEND_INTERNAL_URL` is missing in `webhooks`.
- `CORS_ORIGINS` contains `*`.
- `STORAGE_PROVIDER=s3` without AWS credentials.

---

## Quality Gates (Fitness Functions)

```bash
# Backend
cd backend && ruff check src tests && lint-imports && LLM_PROVIDER=mock pytest

# Webhooks
cd webhooks && ruff check src tests && LLM_PROVIDER=mock pytest

# Frontend
cd frontend && npm run lint && npx tsc --noEmit && npm run build
```

---

## License

Licensed under the **Apache License 2.0** — see [LICENSE](LICENSE) for details. Commercial use, modification, and distribution are permitted.
