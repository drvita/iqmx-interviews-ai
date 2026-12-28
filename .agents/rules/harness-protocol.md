# Harness Protocol — TalentFlow AI

Este repositorio opera bajo el protocolo de **Fábrica de Desarrollo Agéntica**.

## 1. Lectura de Arquitectura y Navegación de Memoria
1. Lee primero [ARCHITECTURE.md](../../ARCHITECTURE.md) y el `ARCHITECTURE.md` del servicio afectado (`backend/`, `webhooks/`, `frontend/`).
2. Consulta `02-docs/INDEX.md` (ignorado en Git) y abre únicamente los nodos relacionados.

## 2. Triage Inicial
- **Tarea Sencilla** (1–2 archivos, sin cambios de migraciones, contratos internos, auth/secretos ni UI compleja): ejecución directa + validación técnica.
- **Tarea Compleja** (multi-servicio, migraciones Alembic, endpoints internos, seguridad/HMAC o flujos UI): activa `.agents/skills/architecture-reviewer/SKILL.md`.

## 3. Ciclo para Tareas Complejas
1. **Spec:** Abrir o crear `02-docs/specs/SPEC-XXX-slug/spec.md`.
2. **Builder:** Implementar respetando fronteras de servicio y validaciones reales (`LLM_PROVIDER=mock` en tests).
3. **Revisores Independientes:**
   - Subagente `research` (solo lectura): audita seguridad (startup guard, HMAC, `X-Internal-Secret`, CORS, StorageService, migraciones reversibles) y fronteras de servicio.
   - Subagente `browser`: valida UI en `1280x800` y `390x844` cuando haya cambios en `frontend/`.
4. **Evaluador (máx. 3 intentos):**
   - Si aprueba sin errores: verificar `git status --short` (excluyendo `02-docs/`, `.env*`, `backend/media/`, `*.sqlite*`), crear un **Conventional Commit** atómico solo con los archivos del SPEC y registrar el hash en `evaluacion.md`.
   - Si falla en el 3.er intento: detener y escalar al Ingeniero sin commit.
