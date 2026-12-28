# Changelog

All notable changes to **TalentFlow AI** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Service-based architecture documentation (`ARCHITECTURE.md`, `backend/ARCHITECTURE.md`, `webhooks/ARCHITECTURE.md`, `frontend/ARCHITECTURE.md`, `AGENTS.md`).
- Internal backend REST API (`/api/v1/internal/*`) protected by `X-Internal-Secret` (`hmac.compare_digest`).
- Typed `BackendInternalClient` (`httpx`) in `webhooks/` with timeout and idempotent retry support.
- `pyproject.toml` fitness functions (`ruff`, `pytest`, `import-linter` layer enforcement) for `backend/` and `webhooks/`.
- `LLM_PROVIDER=mock` support in `backend/` and `webhooks/` for quota-free testing.
- `/api/health` endpoints verifying Postgres, Redis, and cross-service connectivity.
- `frontend` service and `condition: service_healthy` orchestration in `docker-compose.local.yml`.
- Production startup guards for wildcard `CORS_ORIGINS` and missing S3 credentials.
- Configurable Telegram bot username via `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` (`frontend/lib/config.ts`).

### Changed
- Rebranded platform to **TalentFlow AI** with a flat HR SaaS visual identity (`#FAF9F6`, `#0F766E`, `#C2410C`, `DM Sans` + `Inter`, zero gradients).
- Replaced proprietary license with **Apache License 2.0**.
- Hardened `webhooks/` CORS middleware to use `CORS_ORIGINS` instead of `*`.
- Moved job profile embedding background scheduling from `crud/job_profile.py` to `api/v1/endpoints/job_profile.py`.
- Rewrote `README.md` and `.env.example` for clean open-source portfolio deployment.

### Removed
- Eliminated 11 duplicate SQLAlchemy ORM models from `webhooks/src/models/`.
- Removed `backend/src/scratch/` temporary scripts.
- Removed hardcoded private company names, domains, and `file:///` links.

### Security
- Prevented `Admin` account linking bypass via `link-identity` and role/partner overwrite in `register-interviewer`.
- Switched `link-admin` verification code comparison to constant-time `hmac.compare_digest`.
- Stopped returning raw magic-link tokens in internal API JSON responses and sanitized internal exception messages.
