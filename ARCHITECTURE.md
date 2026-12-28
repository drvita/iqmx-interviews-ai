# ARCHITECTURE.md — TalentFlow AI (Multi-Role Interview Platform)

> Arquitectura del monorepo **TalentFlow AI** (licencia Apache 2.0, uso comercial permitido).
> Demuestra una **Arquitectura Basada en Servicios (*Service-Based*)** desplegada con Docker Compose (desarrollo local y producción), con contratos internos en [./backend/ARCHITECTURE.md](./backend/ARCHITECTURE.md), [./webhooks/ARCHITECTURE.md](./webhooks/ARCHITECTURE.md) y [./frontend/ARCHITECTURE.md](./frontend/ARCHITECTURE.md).

---

## 1. Definición del Problema y Restricciones

### Problema de negocio
Los equipos de reclutamiento necesitan automatizar las primeras entrevistas técnicas y conductuales sin perder consistencia, contexto de la vacante ni trazabilidad de los candidatos. **TalentFlow AI** combina:
- Un **panel web multi-rol** (`Admin`, `Interviewer` / `Partner`, `Candidate`) para gestionar vacantes, CVs, invitaciones y entrevistas con audio/video.
- Un **agente conversacional (Diana)** en Telegram con debouncing en Redis y memoria persistente en PostgreSQL (`PostgresSaver`).
- **Matching semántico CV ↔ Vacante** usando embeddings y `pgvector`.

### Actores y casos de uso críticos
| Actor | Canal | Casos de uso críticos |
| :--- | :--- | :--- |
| **Admin** | Web (`frontend/`) | 1. Administrar usuarios, partners, vacantes, configuración global y reportes. |
| **Interviewer / Partner** | Web / Telegram | 2. Crear perfiles de puesto (`JobProfile`), invitar candidatos y revisar transcripciones/feedback. |
| **Candidate** | Web / Telegram | 3. Subir CV, postularse y completar la entrevista técnica/conductual por voz o texto. |
| **Operador / Evaluador** | Docker Compose | 4. Levantar entorno local completo con healthchecks o desplegar en VPS/Coolify con guards de seguridad. |

### Restricciones reales
- **Producción real:** Freno de arranque seguro (`startup guard`) cuando `APP_ENV=production` verificando secretos críticos, CORS estricto (`CORS_ORIGINS`), validación HMAC de Telegram y Sentry activo únicamente en producción.
- **Fuente única de verdad de datos:** **`backend/` es el único dueño de las tablas de negocio y migraciones Alembic.** `webhooks/` solo gestiona sus checkpoints de LangGraph (`PostgresSaver`) y consume el negocio vía API interna protegida con `X-Internal-Secret` (eliminando la duplicación de 11 modelos ORM).
- **Almacenamiento unificado:** `StorageService` en `backend/` (Local hoy → S3 en producción).
- **Pruebas ligeras:** `LLM_PROVIDER=mock` para ejecutar tests en CI/local sin consumir cuota de Gemini.
- **Identidad pública:** **TalentFlow AI**, bot configurable por variable de entorno, licencia **Apache 2.0**.

---

## 2. Principios Rectores y *Trade-offs*

| Prioridad | Atributo de Calidad | Cómo se materializa | *Trade-off* aceptado |
| :--- | :--- | :--- | :--- |
| 1 | **Separación por servicio sin duplicación** | `backend/` posee el esquema relacional/`pgvector` y `webhooks/` consume endpoints internos autenticados. | Latencia HTTP interna mínima entre `webhooks/` y `backend/` a cambio de cero modelos duplicados. |
| 2 | **Seguridad en producción** | Startup guard, CORS estricto, HMAC Telegram, `X-Internal-Secret`, contraseñas complejas y S3 privado. | Arranque estricto falla rápido si faltan secretos en `APP_ENV=production`. |
| 3 | **Resiliencia conversacional** | `RedisDebouncer` agrupa ráfagas de mensajes en Telegram antes de invocar LangGraph. | Ventana breve de espera configurable (`DEBOUNCE_WAIT_SECONDS`). |
| 4 | **Observabilidad y portabilidad** | `/api/health` en ambos servicios Python, Sentry solo en producción y `StorageService` Local/S3. | Requiere Redis y Postgres (`pgvector`) en local vía Docker Compose. |

---

## 3. Estilo Arquitectónico (Macro e Interno)

- **Nivel Macro — Arquitectura Basada en Servicios (*Service-Based*):**
  3 servicios de aplicación + 2 de infraestructura orquestados con Docker Compose:
  - `backend/` (`api`, puerto `8000`): Core REST API, dueño exclusivo del modelo relacional/`pgvector` y Alembic.
  - `webhooks/` (`webhooks`, puerto `8002`): Agente Diana (LangGraph), webhooks Telegram y `RedisDebouncer`.
  - `frontend/` (`frontend`, puerto `3000`): Next.js 16 App Router + `server.js` proxy WebSockets.
  - `db`: PostgreSQL 15 + `pgvector`.
  - `redis`: Redis para debouncing y estado efímero.
- **Nivel Interno:**
  - `backend/`: Capas modulares (`api → services → crud/models`) con puertos de Storage, Transcripción y LLM.
  - `webhooks/`: Grafo LangGraph multi-rol modular + cliente HTTP interno hacia `backend/`.
  - `frontend/`: App Router con `lib/request.ts` centralizado y Server Actions por dominio.

---

## 4. Stack, Patrones, Fitness Functions y 12-Factor

- **Backend & Webhooks:** Python 3.11+, FastAPI, SQLAlchemy 2.0, Alembic (*Expand & Contract*), `pgvector`, Redis, LangGraph + `PostgresSaver`, `boto3` (S3), `edge-tts`, Gemini / Whisper / Mock, Sentry.
- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, `http-proxy` (`server.js`).
- **Fitness Functions:**
  - `backend/`: `ruff check`, `lint-imports` (fronteras de capas), `pytest` con `LLM_PROVIDER=mock`, `alembic upgrade/downgrade`.
  - `webhooks/`: `ruff check`, `pytest` (mocks de API interna y LLM).
  - `frontend/`: `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- **Cloud-Ready (12-Factor):** Configuración 100% por variables de entorno, `StorageService` Local/S3, procesos *stateless* (estado en Postgres/Redis), logs a `stdout`, healthchecks en `docker-compose.local.yml` y `docker-compose.yml`.

---

## 5. Diagramas C4 y Secuencia (Mermaid)

### C4 Nivel 1 — Diagrama de Contexto
```mermaid
flowchart TB
    Admin["Admin"]
    Interviewer["Interviewer / Partner"]
    Candidate["Candidate"]
    System["TalentFlow AI (backend + webhooks + frontend)"]
    TG["Telegram Bot API"]
    LLM["Proveedor LLM (Gemini / Mock)"]
    S3["Almacenamiento (Local / S3)"]

    Admin -->|"Gestiona usuarios, partners y reportes"| System
    Interviewer -->|"Crea vacantes y revisa resultados"| System
    Candidate -->|"Realiza entrevistas (Web / Voz)"| System
    Candidate -->|"Conversa con Diana"| TG
    TG -->|"Webhook HMAC"| System
    System -->|"Inferencia / Embeddings"| LLM
    System -->|"CVs y audios privados"| S3
```

### C4 Nivel 2 — Contenedores (Service-Based)
```mermaid
flowchart TB
    subgraph Platform["TalentFlow AI (Docker Compose)"]
        FE["frontend (Next.js 16 + proxy WS :3000)"]
        API["backend Core API (FastAPI + Alembic :8000)"]
        WH["webhooks Agente Diana (FastAPI + LangGraph :8002)"]
        DB["PostgreSQL 15 + pgvector (:5432)"]
        Redis["Redis (:6379)"]
    end

    S3["Storage (Local / S3)"]
    TG["Telegram Bot API"]

    FE -->|"Server Actions (lib/request.ts)"| API
    FE -->|"Server Actions internas"| WH
    WH -->|"Internal HTTP (X-Internal-Secret)"| API
    API -->|"SQLAlchemy 2.0 + Alembic"| DB
    WH -->|"PostgresSaver checkpoints"| DB
    WH -->|"RedisDebouncer"| Redis
    API -->|"Cache / estado efimero"| Redis
    API -->|"StorageService"| S3
    TG <-->|"Webhook / SendMessage"| WH
```

### C4 Nivel 3 — Frontera de Datos (Eliminación de Modelos Duplicados)
```mermaid
flowchart LR
    subgraph API["backend/ (Dueno de negocio)"]
        Routers["API v1 + Internal Endpoints"]
        Services["Services (Interviewer, Storage, Transcription, LLM)"]
        CRUD["CRUD + SQLAlchemy Models + Alembic"]
    end

    subgraph WH["webhooks/ (Agente Diana)"]
        WebhookAPI["Webhook Telegram + Internal"]
        Debouncer["RedisDebouncer"]
        Graph["LangGraph Multi-Rol"]
        Client["BackendInternalClient (HTTP)"]
        Saver["PostgresSaver (solo checkpoints)"]
    end

    WebhookAPI --> Debouncer
    Debouncer --> Graph
    Graph --> Client
    Graph --> Saver
    Client -->|"X-Internal-Secret"| Routers
    Routers --> Services
    Services --> CRUD
```

### Secuencia 1 — Entrevista Web con Audio y Evaluación
```mermaid
sequenceDiagram
    actor C as Candidate
    participant FE as frontend (Next.js)
    participant API as backend (FastAPI)
    participant ST as StorageService (Local/S3)
    participant AI as Transcription + LLM
    participant DB as PostgreSQL + pgvector

    C->>FE: Graba respuesta de audio
    FE->>API: Envia audio via lib/request.ts
    API->>ST: Guarda audio privado
    API->>AI: Transcribe audio y evalua respuesta
    AI-->>API: Transcripcion + siguiente pregunta / feedback
    API->>DB: Persiste mensaje y resultado
    API-->>FE: Respuesta estructurada
    FE-->>C: Muestra transcripcion y audio TTS
```

### Secuencia 2 — Telegram → Redis Debouncer → LangGraph → Internal API
```mermaid
sequenceDiagram
    actor U as Usuario Telegram
    participant TG as Telegram Bot API
    participant WH as webhooks (Diana)
    participant R as RedisDebouncer
    participant G as LangGraph + PostgresSaver
    participant API as backend Internal API

    U->>TG: Envia 2 mensajes rapidos
    TG->>WH: POST /api/v1/webhooks/telegram (Secret Header)
    WH->>WH: Valida X-Telegram-Bot-Api-Secret-Token
    WH->>R: Encola y espera ventana de debounce
    R-->>WH: Mensajes agrupados
    WH->>G: Invoca grafo multi-rol (thread_id)
    G->>API: Consulta/crea negocio (X-Internal-Secret)
    API-->>G: Respuesta autorizada
    G-->>WH: Respuesta de Diana
    WH->>TG: Envia respuesta al chat
    TG-->>U: Mensaje entregado
```

---

## 6. Siguientes Pasos (Cadena de Skills)

1. **`software-factory-harness`**: Configurado en `./AGENTS.md`, `./.agents/` y `./02-docs/` (ignorado en Git).
2. **`changelog-generator`**: Usar en `SPEC-005` para generar `CHANGELOG.md` bajo Keep a Changelog 1.1.0.
