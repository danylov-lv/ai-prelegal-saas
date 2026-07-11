"""Application configuration and filesystem paths."""

from __future__ import annotations

import os
from pathlib import Path

# backend/app/config.py -> backend/
BACKEND_DIR = Path(__file__).resolve().parent.parent

# Repository root holds the shared catalog and document templates.
REPO_ROOT = Path(os.environ.get("REPO_ROOT", BACKEND_DIR.parent))
TEMPLATES_DIR = Path(os.environ.get("TEMPLATES_DIR", REPO_ROOT / "templates"))
CATALOG_PATH = Path(os.environ.get("CATALOG_PATH", REPO_ROOT / "catalog.json"))

# Directory holding the statically exported frontend (Next.js `out/`).
# In Docker the build copies the export here; locally it may not exist yet.
STATIC_DIR = Path(os.environ.get("FRONTEND_DIST", BACKEND_DIR / "static"))

# SQLite database file. Recreated from scratch on every application start
# so each container run begins with a clean database (see database.py).
DATABASE_PATH = Path(os.environ.get("DATABASE_PATH", BACKEND_DIR / "prelegal.db"))

OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
OPENROUTER_MODEL = os.environ.get(
    "OPENROUTER_MODEL",
    "openrouter/openai/gpt-oss-120b",
)
OPENROUTER_BASE_URL = os.environ.get(
    "OPENROUTER_BASE_URL",
    "https://openrouter.ai/api/v1",
)
OPENROUTER_TIMEOUT_SECONDS = float(os.environ.get("OPENROUTER_TIMEOUT_SECONDS", "30"))
