# AI Agent Interviewer

Este es un proyecto **privado y propietario** de la empresa **IQISSMexico**.

* **Autor:** Salvador Gonzalez Galindo
* **Licencia:** Privada y Propietaria. Todos los derechos reservados. Consulte el archivo [LICENSE](file:///Users/laclavees12345/code/iqissmexico/Interview/LICENSE) para obtener más detalles.

---

## Descripción del Proyecto
Este sistema desarrolla un agente con Inteligencia Artificial (Diana) diseñado para realizar entrevistas técnicas y de comportamiento. Automatiza y mejora el proceso de selección de talento utilizando tecnologías avanzadas de LLMs (Gemini), backend modular (FastAPI + LangGraph) y frontend responsivo (Next.js).

---

## 🏗️ Arquitectura de Microservicios e Infraestructura

El proyecto está estructurado mediante una **arquitectura basada en microservicios** orquestada con Docker Compose, separando las operaciones del Core API de la lógica conversacional del agente.

### Componentes / Servicios:
1. **`db` (Base de Datos):** Instancia de PostgreSQL con la extensión `pgvector` para realizar búsquedas semánticas vectoriales. Es compartida por todos los microservicios.
2. **`api` (Core Backend API):**
   - Construido con FastAPI.
   - Encargado de administrar operaciones de datos (Usuarios, Vacantes, Entrevistas).
   - **Es el único servicio responsable de aplicar migraciones de esquema de base de datos (`alembic`).**
3. **`webhooks` (Servicio del Agente / Diana):**
   - Construido con FastAPI y LangGraph.
   - Aloja el grafo conversacional de la asistente **Diana** (Diana Agent LLM + ToolNode) y los webhooks para las integraciones de chat (como Telegram en `/api/webhooks/telegram`).
   - Aísla el almacenamiento de checkpointers persistentes de LangGraph (`PostgresSaver`) y las invocaciones al modelo del API principal.
4. **`frontend` (Interfaz de Usuario):**
   - Panel de administración e interfaz de entrevistas construido en Next.js (App Router), TypeScript y Tailwind CSS.

---

## 🚀 Despliegue en Producción con Coolify (Reglas Críticas)

Este repositorio está optimizado para su despliegue continuo autohospedado a través de **Coolify** utilizando el archivo `docker-compose.yml`. Al configurar el recurso en Coolify, se deben respetar de forma estricta las siguientes consideraciones:

### 1. No Exponer Puertos en el Host (`ports`)
Coolify gestiona el tráfico entrante utilizando su propio proxy inverso interno (Traefik/Nginx). Mapear puertos físicos del host puede ocasionar conflictos de red o fallos de enrutamiento.
- **Acción Obligatoria:** Comentar o remover las secciones `ports:` de los servicios `api`, `webhooks` y `frontend` en la configuración de producción.
- **Enrutamiento:** Mapear los dominios externos deseados (ej: `api.tudominio.com`, `webhooks.tudominio.com`, `app.tudominio.com`) en la interfaz de Coolify, dirigiéndolos hacia el puerto interno expuesto por cada contenedor (puerto `8000` para backend y webhooks, puerto `3000` para frontend).

### 2. Comunicación Interna entre Servicios
Los microservicios se comunican de forma interna a través de la red del compose utilizando sus nombres de servicio como hostname.
- **Acción:** Asegurar que la cadena de conexión `DATABASE_URL` apunte a `db` en lugar de `localhost` o una IP (ejemplo: `postgresql://user:pass@db:5432/db_name`).
- El DNS interno de Docker resolverá el nombre automáticamente.

### 3. Variables de Entorno
No incluir valores sensibles directamente en el archivo `docker-compose.yml`. 
- **Acción:** Copiar los nombres de las variables de [.env.example](file:///Users/laclavees12345/code/iqissmexico/Interview/.env.example) y configurar sus valores correspondientes en la pestaña de **Environment Variables** en la consola de administración de Coolify.

---

## 🛠️ Desarrollo Local

### Prerrequisitos
- [Docker](https://www.docker.com/get-started) y [Docker Compose](https://docs.docker.com/compose/install/)

### Iniciar el Entorno
1. Duplique y configure su archivo de variables:
   ```bash
   cp .env.example .env
   ```
2. Construya y levante los contenedores en segundo plano:
   ```bash
   docker compose up --build -d
   ```
   *   Base de datos PostgreSQL en el puerto `5432`.
   *   Core REST API en `http://localhost:8000`.
   *   Webhooks / Agente Diana en `http://localhost:8002`.
   *   Frontend en `http://localhost:8001`.

### Detener el Entorno
```bash
docker compose down
```

---

## 📖 Documentación de la API (Swagger UI)
Ambos microservicios backend de FastAPI generan documentación interactiva accesible en el navegador:
*   **Core Backend API Docs:** `http://localhost:8000/docs` (Prefijo: `/api`)
*   **Webhooks / Agent Docs:** `http://localhost:8002/docs` (Prefijo: `/api/webhooks`)

---

## 🌱 Inicializar la Base de Datos (Semilla)
Para cargar datos iniciales de prueba (roles `Admin`, `Interviewer`, `Candidate`, usuarios y vacantes de demostración) en su base de datos local:
```bash
docker exec ai-agent-interviewer_api python src/db/seed.py
```

---

## 🧪 Pruebas Unitarias e Integración (Pytest)

Las pruebas están configuradas para ejecutarse contra una **base de datos SQLite en memoria** (`sqlite:///:memory:`), lo que asegura rapidez y aislamiento absoluto.

### 1. Ejecutar Pruebas del Backend
```bash
docker compose run --rm api pytest
```
*O de forma local con el entorno virtual activo:*
```bash
cd backend
.venv/bin/pytest
```

### 2. Ejecutar Pruebas del Webhook / Agente
Ejecute la suite de pruebas unitarias locales para las herramientas y nodos de Diana desde el directorio raíz:
```bash
PYTHONPATH=webhooks/src:webhooks backend/.venv/bin/pytest webhooks/tests
```

---

## 🎨 Estructura del Proyecto
*   `backend/`: Código de servidor, modelos ORM de SQLAlchemy, esquemas Pydantic y migraciones con Alembic.
*   `webhooks/`: Grafo LangGraph modularizado del agente Diana (`nodes/`, `tools/`, `utils/`) y controladores de endpoints de mensajería (Telegram).
*   `frontend/`: Interfaz Next.js 15 que consume las APIs mediante Server Actions de forma segura.
