import logging

import sentry_sdk
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.api.v1.api import api_router
from src.core.config import settings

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

app = FastAPI(title="AI Webhooks Microservice")

# Add CORS Middleware with restricted origins from settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(api_router, prefix="/api")

@app.on_event("startup")
def startup_event():
    """
    Startup tasks for Webhooks: validate security configurations.
    """
    logger.info("Initializing Webhooks startup checks...")
    try:
        settings.validate()
        logger.info("Webhooks settings validated successfully.")
    except ValueError as e:
        logger.error(f"Critical Configuration Error in Webhooks: {e}")
        if settings.APP_ENV == "production":
            raise e

@app.get("/")
async def root():
    """
    Root endpoint serving as a health check.
    """
    return {"status": "webhooks-run"}
