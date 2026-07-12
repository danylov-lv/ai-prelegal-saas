"""FastAPI application entry point.

Serves the JSON API under `/api` and the statically exported Next.js frontend
for every other path. A single container runs this app on port 8000.
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .auth_routes import router as auth_router
from .chat import router as chat_router
from .config import STATIC_DIR
from .database import init_database
from .documents_routes import router as documents_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Recreate the temporary database on every start.
    init_database()
    yield


app = FastAPI(title="Prelegal", version="0.1.0", lifespan=lifespan)
app.include_router(chat_router)
app.include_router(auth_router)
app.include_router(documents_router)


@app.get("/api/health")
def health() -> JSONResponse:
    """Liveness check."""
    return JSONResponse({"status": "ok"})


# Serve the statically exported frontend. `html=True` resolves directory paths
# to their index.html, so client-side routes such as /login are served
# correctly. Mounted last so it does not shadow the /api routes above.
if STATIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
