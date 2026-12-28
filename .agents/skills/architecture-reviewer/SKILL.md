---
name: architecture-reviewer
description: >-
  Orquesta el ciclo Spec -> Builder -> Revisores -> Evaluador (max 3 intentos)
  con commit atomico por SPEC aprobado para TalentFlow AI (backend, webhooks, frontend).
---

# Architecture Reviewer — TalentFlow AI

## Paso 0: Contexto y Triage
1. Lee `ARCHITECTURE.md`, el `ARCHITECTURE.md` del servicio afectado y `02-docs/INDEX.md`.
2. Identifica los servicios involucrados (`backend`, `webhooks`, `frontend`).

## Paso 1: Especificación
Usa o crea `02-docs/specs/SPEC-XXX-slug/` desde `02-docs/specs/_TEMPLATE/`.

## Paso 2: Builder y Validación Técnica
```bash
# Backend
cd backend && ruff check src tests && lint-imports && LLM_PROVIDER=mock pytest
# Webhooks
cd webhooks && ruff check src tests && pytest
# Frontend
cd frontend && npm run lint && npx tsc --noEmit && npm run build
# Salud
curl -sf http://localhost:8000/api/health
curl -sf http://localhost:8002/api/health
```

## Paso 3: Revisores Independientes
- **`research` (Seguridad y Arquitectura):** Audita `X-Internal-Secret`, `X-Telegram-Bot-Api-Secret-Token`, startup guard de producción, CORS estricto, `StorageService`, cero modelos ORM duplicados en `webhooks/` y migraciones Alembic reversibles. Registra en `review-seguridad.md`.
- **`browser` (UX/UI):** Si hay cambios en `frontend/`, prueba flujos clave en `1280x800` y `390x844`. Registra en `review-ux-ui.md`.

## Paso 4: Evaluador (máx. 3 intentos)
Actualiza `evaluacion.md` comparando evidencia contra `spec.md`.
- Si todo pasa sin errores:
  1. Verifica `git status --short` (excluyendo `02-docs/`, `.env*`, `backend/media/`, `*.sqlite*`).
  2. Crea un Conventional Commit atómico solo con los archivos del SPEC:
     ```bash
     git add <archivos-del-spec> && git commit -m "<tipo>(<servicio>): <resumen> (SPEC-XXX)"
     ```
  3. Registra el hash en `evaluacion.md`, marca `APROBADO` y actualiza `02-docs/servicios/` y `02-docs/INDEX.md`.
- Si falla y el intento es `< 3`: devolver al Builder (sin commit).
- Si falla en el intento `3`: marcar `REQUIERE_INTERVENCION_HUMANA` y escalar al Ingeniero (sin commit).
