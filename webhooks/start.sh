#!/bin/sh

echo "Starting Uvicorn for Webhooks..."
if [ "$APP_ENV" = "production" ]; then
    echo "Running Webhooks in PRODUCTION mode (No reload, 2 workers)..."
    exec uvicorn src.main:app --host 0.0.0.0 --port 8000 --workers 2
else
    echo "Running Webhooks in DEVELOPMENT mode (Reload enabled)..."
    exec uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
fi
