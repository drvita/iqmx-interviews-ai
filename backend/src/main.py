import os
import logging
import sentry_sdk
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from src.api.v1.api import api_router
import src.models
from src.core.config import settings
from src.db.session import check_connection

if settings.SENTRY_DSN and settings.APP_ENV == "production":
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.APP_ENV,
        send_default_pii=True,
        traces_sample_rate=1.0,
    )

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)

logger = logging.getLogger(__name__)

# Ensure media directory exists
os.makedirs("media/audios", exist_ok=True)

app = FastAPI(title="AI Agent Interviewer API")

# Add CORS Middleware with restricted origins from settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve media files
app.mount("/media", StaticFiles(directory="media"), name="media")

# Register routes
app.include_router(api_router, prefix="/api")

@app.on_event("startup")
def startup_event():
    """
    Startup tasks: validate security settings and verify database connection.
    """
    logger.info("Initializing API startup checks...")
    # 1. Validate environment configuration/secrets
    try:
        settings.validate()
        logger.info("Configuration validation successful.")
    except ValueError as e:
        logger.error(f"Critical Configuration Error: {e}")
        # In production, raise exception to halt startup
        if settings.APP_ENV == "production":
            raise e
            
    # 2. Check Database Connection
    if check_connection():
        logger.info("Database connection verified successfully.")
    else:
        logger.warning("Database connection check failed during startup.")

@app.get("/")
async def root():
    """
    Root endpoint serving as a health check.
    """
    return {"status": "run"}
