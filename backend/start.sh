#!/bin/sh

echo "Running migrations..."
alembic upgrade head

echo "Starting Uvicorn..."
if [ "$APP_ENV" = "production" ]; then
    echo "Running in PRODUCTION mode (No reload, 4 workers)..."
    exec uvicorn src.main:app --host 0.0.0.0 --port 8000 --workers 4
else
    echo "Running in DEVELOPMENT mode (Reload enabled)..."
    exec uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
fi
