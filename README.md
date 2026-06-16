# AI Agent Interviewer

Este es un proyecto **privado y propietario** de la empresa **IQISSMexico**.

* **Autor:** Salvador Gonzalez Galindo
* **Licencia:** Privada y Propietaria. Todos los derechos reservados. Consulte el archivo [LICENSE](file:///Users/laclavees12345/code/iqissmexico/Interview/LICENSE) para obtener más detalles.

---

## 📋 Descripción del Proyecto
Este sistema desarrolla un agente con Inteligencia Artificial (**Diana**) diseñado para realizar entrevistas técnicas y de comportamiento. Automatiza y mejora el proceso de selección de talento utilizando tecnologías avanzadas de LLMs (Gemini), backend modular (FastAPI + LangGraph) y frontend responsivo (Next.js).

---

## 🏗️ Arquitectura de Microservicios e Infraestructura
El proyecto está estructurado mediante una **arquitectura basada en microservicios** orquestada con Docker Compose, separando las operaciones del Core API de la lógica conversacional del agente.

```mermaid
graph TD
    Frontend[Frontend - Next.js 15] -->|Server Actions via request.ts| API[Core Backend API - FastAPI]
    Frontend -->|Server Actions via request.ts| Webhooks[Agent Diana - FastAPI + LangGraph]
    API -->|SQLAlchemy 2.0| DB[(PostgreSQL + pgvector)]
    Webhooks -->|PostgresSaver Checkpointers| DB
    Webhooks -->|REST Calls| API
```

### Componentes / Servicios:
1. **`db` (Base de Datos):** Instancia de PostgreSQL con la extensión `pgvector` para búsquedas semánticas vectoriales (comparación de CVs con perfiles de puesto). Es compartida por todos los microservicios.
2. **`api` (Core Backend API):**
   - Construido con FastAPI.
   - Administra el modelo relacional (Usuarios, Vacantes, Entrevistas, Candidatos).
   - **Es el único servicio responsable de aplicar migraciones de esquema de base de datos (`alembic`).**
3. **`webhooks` (Servicio del Agente / Diana):**
   - Construido con FastAPI y LangGraph.
   - Aloja el grafo conversacional del agente (**Diana Agent LLM + ToolNode**) y los webhooks para integraciones de chat (como Telegram en `/api/webhooks/telegram`).
   - Aísla el almacenamiento de checkpointers persistentes de LangGraph (`PostgresSaver`) y las invocaciones al modelo del API principal.
4. **`frontend` (Interfaz de Usuario):**
   - Panel de administración e interfaz de entrevistas construido en Next.js (App Router), TypeScript y Tailwind CSS.

---

## 🔑 Modelo de Roles del Sistema
El sistema cuenta con tres roles principales que controlan el acceso a los módulos y las vistas:

*   **`Admin` (Administrador del Sistema):** Posee acceso global para administrar usuarios, socios (partners), vacantes, configuración general y ver reportes consolidados.
*   **`Interviewer` (Reclutador / Entrevistador):** Vinculado opcionalmente a un socio/partner. Administra las vacantes y perfiles de puesto asignados a su cuenta, crea invitaciones de entrevista, y consulta los resultados y la retroalimentación de los candidatos.
*   **`Candidate` (Candidato):** Rol con acceso restringido. Únicamente puede ver su dashboard de postulaciones, actualizar su información de CV y realizar la entrevista interactiva asociada a su invitación única (UUID).

---

## 🤖 Guía de Desarrollo y Codificación (Especial para Agentes de IA y Desarrolladores)

> [!IMPORTANT]
> Si eres un agente de desarrollo de IA o un colaborador del proyecto, sigue estrictamente las siguientes directrices y convenciones del repositorio para asegurar la consistencia del código.

### 1. Backend (Core API)
*   **Tecnologías:** FastAPI, SQLAlchemy 2.0 (declarativo con `Mapped` y `mapped_column`), Pydantic V2.
*   **Estructura:**
    *   Modelos de Base de Datos: Centralizados en `backend/src/models/`.
    *   Esquemas de Entrada/Salida: Definidos en `backend/src/schemas/`.
    *   Operaciones CRUD: Desacopladas de las rutas en `backend/src/crud/` para mantener las vistas limpias.
*   **Base de Datos y Migraciones (Alembic):**
    *   **NUNCA** apliques cambios de base de datos directamente o mediante scripts manuales en producción.
    *   Cualquier cambio a los modelos requiere generar una migración:
        ```bash
        docker exec -it ai-agent-interviewer_api alembic revision --autogenerate -m "descripción_del_cambio"
        ```
    *   Para aplicar migraciones localmente:
        ```bash
        docker exec -it ai-agent-interviewer_api alembic upgrade head
        ```

### 2. Frontend (Next.js 15)
*   **Tecnologías:** Next.js (App Router), TypeScript, Tailwind CSS.
*   **Consumo de API y Comunicación (Regla Crítica):**
    *   **Prohibido** usar `fetch` directamente en componentes de cliente o servidor con URLs hardcodeadas.
    *   Toda la comunicación de red debe centralizarse a través del helper global `request` ubicado en [request.ts](file:///Users/laclavees12345/code/iqissmexico/Interview/frontend/lib/request.ts).
    *   El helper `request` administra automáticamente la inyección de la cookie `auth_token` como header `Authorization: Bearer <token>`, y propaga las cabeceras del cliente (`X-Forwarded-For`, `User-Agent`) cuando se ejecuta del lado del servidor.
    *   Las peticiones deben invocarse preferiblemente dentro de **Server Actions** (`"use server"`) creadas en archivos `actions.ts` de cada módulo (ej. `frontend/app/admin/interviews/actions.ts`), y ser llamadas desde los componentes de React.
*   **Componentes de Perfil y Acciones Globales:**
    *   Para evitar duplicación y garantizar mantenibilidad, las vistas de perfil de todos los roles (`Admin`, `Interviewer`, `Candidate`) se unificaron en base a componentes globales:
        *   [ProfileSummaryCard](file:///Users/laclavees12345/code/iqissmexico/Interview/frontend/components/ProfileSummaryCard.tsx): Diseñado bajo enfoque *Mobile-First*, gestiona el resumen del perfil y datos personales de manera responsiva.
        *   [TelegramLinkingCard](file:///Users/laclavees12345/code/iqissmexico/Interview/frontend/components/TelegramLinkingCard.tsx): Centraliza de forma interactiva y asíncrona la vinculación y desvinculación de canales mediante códigos temporales.
        *   Las Server Actions comunes de vinculación, generación de código y desvinculación por proveedor (`unlinkProviderAction`) se encuentran en [profile-actions.ts](file:///Users/laclavees12345/code/iqissmexico/Interview/frontend/lib/profile-actions.ts).
*   **Internacionalización (i18n):**
    *   El frontend soporta multi-idioma mediante un sistema de traducción local.
    *   Utiliza el contexto de idioma `LanguageContext` y los diccionarios JSON en `frontend/dictionaries/` (ej. `es.json`). Usa la función de traducción `t("clave")` para textos visibles en la UI.

### 3. Agente Diana (LangGraph & Webhooks)
*   **Tecnologías:** LangGraph, FastAPI, `PostgresSaver`.
*   **Username del Bot de Telegram:** `@iqissAdminBot`
*   **Grafo Conversacional y Estado:**
    *   El grafo del agente está estructurado de manera modular en `webhooks/src/agents/chat/`.
    *   [main.py](file:///Users/laclavees12345/code/iqissmexico/Interview/webhooks/src/agents/chat/main.py): Define la topología del grafo conversacional, agregando nodos y transiciones condicionales.
    *   [state.py](file:///Users/laclavees12345/code/iqissmexico/Interview/webhooks/src/agents/chat/state.py): Define la estructura de estado que fluye a través del grafo.
*   **Checkpoints de Hilos e Integración de Desvinculación:**
    *   Para persistir el contexto de chat, LangGraph almacena checkpointers (`PostgresSaver`) indexados por el `thread_id` (basado en el identificador de chat del proveedor, e.g., Telegram).
    *   Cuando un usuario solicita la **desvinculación** desde el panel del frontend, el core backend gatilla una llamada interna segura a `DELETE /api/v1/webhooks/internal/delete-thread` con la firma `X-Internal-Secret` para purgar físicamente los checkpoints en PostgreSQL. Esto reinicia completamente la conversación y asegura que si el usuario se reconecta reciba un mensaje inicial de bienvenida.
*   **Estructura y Modularidad (Clean Architecture):**
    *   Para evitar saturación de controladores y cumplir con separación de responsabilidades, la lógica de webhooks se modularizó:
        *   [debouncer.py](file:///Users/laclavees12345/code/iqissmexico/Interview/webhooks/src/services/debouncer.py): Servicio especializado en encolar, debouncear y coordinar el flujo de mensajes recibidos de los proveedores de chat de forma asíncrona.
        *   [webhooks.py](file:///Users/laclavees12345/code/iqissmexico/Interview/webhooks/src/api/v1/endpoints/webhooks.py): Controlador expuesto públicamente exclusivo para recepcionar webhooks de mensajería (Telegram, WhatsApp, etc.).
        *   [notifications.py](file:///Users/laclavees12345/code/iqissmexico/Interview/webhooks/src/api/v1/endpoints/notifications.py): Centraliza operaciones de notificaciones manuales y administrativas.
        *   [internal.py](file:///Users/laclavees12345/code/iqissmexico/Interview/webhooks/src/api/v1/endpoints/internal.py): Centraliza acciones del sistema internas y seguras (como purgado de checkpoints).
*   **Instrucciones y Prompting:**
    *   Los prompts de sistema no deben estar hardcodeados en el agente. Deben heredarse dinámicamente del campo `system_prompt` correspondiente al `JobProfile` de la entrevista activa para permitir personalización por vacante.

### 4. Seguridad y Monitoreo de Producción (Fases 1, 2 y 5)
*   **Freno de Arranque Seguro (Startup Protection):** Si `APP_ENV == "production"`, el sistema valida automáticamente durante el evento de inicio (`startup`) que los secretos críticos (`JWT_SECRET`, `INTERNAL_API_SECRET`, `MAGIC_LINK_SECRET`, `TELEGRAM_WEBHOOK_SECRET`) no contengan valores vacíos ni valores inseguros por defecto (como `"super-secret-key-change-it-in-production"`). En caso de configuraciones inseguras, el arranque fallará inmediatamente previniendo despliegues inseguros.
*   **CORS y Orígenes Permitidos:** En producción, se restringen los orígenes CORS mediante la variable de entorno `CORS_ORIGINS` (separados por coma). En desarrollo local, se permiten los puertos locales por defecto para facilitar pruebas.
*   **Firma de Webhooks de Telegram:** Se valida de forma estricta la cabecera `X-Telegram-Bot-Api-Secret-Token` utilizando `hmac.compare_digest` contra `TELEGRAM_WEBHOOK_SECRET`. En producción, cualquier petición sin un token válido es rechazada con un código `HTTP 403 Forbidden`.
*   **Políticas de Complejidad de Contraseña:** Las contraseñas creadas en el registro de usuarios deben cumplir estrictamente con los siguientes requisitos: mínimo 8 caracteres, al menos una mayúscula, una minúscula, un número y un carácter especial.
*   **Monitoreo en Tiempo Real (Sentry):** La integración con **Sentry** está activa y configurada en producción.
    *   Sentry **solo** se inicializará si `SENTRY_DSN` está configurado y el entorno es explícitamente `APP_ENV=production`. En desarrollo local se mantiene apagado para no enviar trazas innecesarias.
    *   Existe un endpoint seguro `/api/sentry-debug` para gatillar una excepción intencional y validar el monitoreo.

### 5. Gestión de Almacenamiento y Acceso Seguro (Local y S3 - Fase 3)
*   **Capa de Almacenamiento Unificada:** Toda la persistencia, lectura y eliminación de archivos físicos (CVs de candidatos, audios de la entrevista) debe enrutarse a través del servicio de almacenamiento unificado [storage.py](file:///Users/laclavees12345/code/iqissmexico/Interview/backend/src/services/storage.py) llamando a `get_storage_service()`.
    *   **Prohibido** realizar operaciones directas de escritura en disco (`open`, `shutil.copyfileobj`) o eliminación directa en disco (`os.remove`) en las rutas de negocio del API.
*   **Seguridad y Aviso de Privacidad (Almacenamiento Privado):**
    *   Para cumplir con el **Aviso de Privacidad** y el resguardo de información personal y grabaciones de voz, el bucket de S3 se configura como **100% privado** (sin acceso público y con ACLs deshabilitadas).
    *   Los archivos subidos a S3 **nunca** exponen sus URLs públicas de AWS. Al guardar archivos, la aplicación almacena rutas lógicas relativas (p. ej., `/media/cvs/uuid.pdf`).
    *   **Proxy Seguro de Descargas:** El backend implementa un enrutamiento en `/media/{folder}/{filename}` protegido con autenticación JWT (`get_current_user`). Cuando un usuario solicita un archivo, el backend lee dinámicamente los bytes del almacenamiento configurado (disco local o S3 privado) y los transmite como respuesta.
    *   El portal frontend (Next.js) descarga los archivos del backend en el lado del servidor mediante Server Actions y los entrega al navegador del cliente en formato Base64. De esta manera, el navegador del usuario final jamás ve ni interactúa con la infraestructura de AWS o las URLs físicas de los servidores.
*   **Control de Acceso Basado en Roles (RBAC) para Archivos:**
    *   **Candidatos (Candidate):** Solo pueden ver y descargar sus propios archivos de CV y sus grabaciones de audio asociadas a sus entrevistas.
    *   **Reclutadores/Entrevistadores (Interviewer):** Solo pueden ver y descargar CVs y audios de entrevistas que estén vinculados directamente a los perfiles de puesto (`JobProfile`) de su propia empresa/socio comercial (`partner_id`).
    *   **Administradores (Admin):** Tienen acceso sin restricciones a todos los archivos.
*   **Aislamiento por Ambiente:** Cuando se utiliza el almacenamiento en la nube, los archivos se estructuran automáticamente en subcarpetas dentro del bucket de S3 utilizando el entorno de la aplicación como prefijo (`{APP_ENV}/cvs/...` o `{APP_ENV}/audios/...`). Esto permite limpiar los archivos de pruebas (`development/`) sin afectar producción.
*   **Configuración del Proveedor:**
    *   `STORAGE_PROVIDER=local`: (Por defecto) Guarda los archivos de manera local en el volumen Docker montado bajo `/media`.
    *   `STORAGE_PROVIDER=s3`: Sube los archivos directamente a AWS S3 de forma privada utilizando la librería `boto3`. Requiere configurar `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET_NAME` y `AWS_S3_REGION_NAME` en su archivo de variables de entorno.

---

## 🛠️ Desarrollo Local (Setup del Proyecto)

### Prerrequisitos
*   [Docker](https://www.docker.com/get-started) y [Docker Compose](https://docs.docker.com/compose/install/)

### Iniciar el Entorno
1. Duplique y configure el archivo de variables de entorno:
   ```bash
   cp .env.example .env
   ```
   *Asegúrese de rellenar la variable `GEMINI_API_KEY` con una clave válida.*

2. Construya y levante los contenedores en segundo plano:
   ```bash
   docker compose up --build -d
   ```
   *Esto iniciará los siguientes servicios:*
   *   **Base de datos (PostgreSQL + pgvector):** Puerto `5432`.
   *   **Core API (FastAPI):** `http://localhost:8000`.
   *   **Webhooks / Agent Diana:** `http://localhost:8002`.
   *   **Frontend (Next.js):** `http://localhost:8001`.

3. Inicialice y siembre la base de datos (Seed):
   Para poblar la base de datos local con datos iniciales (roles, usuarios de prueba: administrador, entrevistador, candidato, perfiles de puesto y un CV de ejemplo):
   ```bash
   docker exec ai-agent-interviewer_api python src/db/seed.py
   ```

### Detener el Entorno
```bash
docker compose down
```

---

## 📖 Documentación de la API (Swagger UI)
Ambos microservicios FastAPI autogeneran su documentación interactiva:
*   **Core Backend API Docs:** `http://localhost:8000/docs` (Prefijo de rutas: `/api`)
*   **Webhooks / Agent Docs:** `http://localhost:8002/docs` (Prefijo de rutas: `/api/webhooks`)

---

## 🧪 Suite de Pruebas Unitarias e Integración (Pytest)

> [!TIP]
> Las pruebas unitarias están configuradas para ejecutarse contra una **base de datos SQLite en memoria** (`sqlite:///:memory:`). Esto garantiza que las pruebas sean rápidas, aisladas y no requieran levantar la base de datos de desarrollo de PostgreSQL.

### 1. Ejecutar Pruebas del Backend (`api`)
Para correr las pruebas unitarias y de integración del Core API dentro del contenedor Docker:
```bash
docker compose run --rm api pytest
```
*O localmente si tienes un entorno virtual de Python activo en `/backend`:*
```bash
cd backend
.venv/bin/pytest
```

### 2. Ejecutar Pruebas del Webhook / Agente
Para correr las pruebas locales de los nodos, herramientas y el flujo conversacional del agente Diana:
```bash
PYTHONPATH=webhooks/src:webhooks backend/.venv/bin/pytest webhooks/tests
```

---

## 🚀 Despliegue en Producción con Coolify (Reglas Críticas)

Este proyecto está optimizado para despliegue continuo en **Coolify** usando el archivo `docker-compose.yml`. Respete estrictamente estas directrices al configurar Coolify:

### 1. No Exponer Puertos en el Host (`ports`)
Coolify gestiona el tráfico de red mediante su proxy inverso interno (Traefik/Nginx). Mapear puertos del host causa conflictos.
*   **Acción Obligatoria:** Comentar o remover las secciones `ports:` de los servicios `api`, `webhooks` y `frontend` en el Compose de producción.
*   **Enrutamiento:** Asigne los dominios correspondientes en la UI de Coolify hacia los puertos internos de los contenedores (puerto `8000` para `api`, `8000` para `webhooks` y `3000` para `frontend`).

### 2. Comunicación Interna
Los contenedores se comunican a través de la red del Compose mediante su service name (ej: `db` para conectar a la base de datos, `api` para peticiones internas del frontend).
*   Use la cadena de conexión de producción apuntando al host `db` en la configuración de la base de datos (`postgresql://user:pass@db:5432/db_name`).

### 3. Variables de Entorno
Configure todas las variables declaradas en [.env.example](file:///Users/laclavees12345/code/iqissmexico/Interview/.env.example) directamente en la sección **Environment Variables** dentro de la consola de administración de Coolify, evitando hardcodear secretos en la configuración del compose.
