import os
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from src.api.v1.api import api_router
import src.models

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)

# Ensure media directory exists
os.makedirs("media/audios", exist_ok=True)

app = FastAPI(title="AI Agent Interviewer API")

# Add CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve media files
app.mount("/media", StaticFiles(directory="media"), name="media")

# Register routes
app.include_router(api_router, prefix="/api")

@app.get("/")
async def root():
    """
    Root endpoint serving as a health check.
    """
    return {"status": "run"}
