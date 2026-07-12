# Prelegal Backend

FastAPI application that exposes the JSON API and serves the statically built
frontend. Managed with [uv](https://docs.astral.sh/uv/).

## Layout

```
backend/
├── app/
│   ├── main.py              # FastAPI app, API routes, static file serving
│   ├── chat.py              # /api/chat, /api/catalog, /api/render routes
│   ├── auth.py              # Password hashing + session/token helpers
│   ├── auth_routes.py       # /api/auth/signup, /login, /logout, /me
│   ├── documents.py         # Document registry: parse catalog + templates
│   ├── documents_store.py   # CRUD for per-user saved documents
│   ├── documents_routes.py  # /api/documents save/list/get
│   ├── schemas.py           # Request/response models
│   ├── services/            # openrouter (LLM) + chat_fallback (offline)
│   ├── database.py          # Temporary SQLite, recreated on every start
│   └── config.py            # Paths and settings
└── tests/                   # pytest
```

The document registry (`documents.py`) reads `catalog.json` and `templates/*.md`
from the repository root once at startup and turns each template into a field
schema plus a normalized block structure used for chat, preview, and PDF.

## Local development

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

The API is then available at http://localhost:8000/api/health.

To serve the frontend too, build the static export and point `FRONTEND_DIST`
at it (the Docker image does this automatically):

```bash
FRONTEND_DIST=../frontend/out uv run uvicorn app.main:app --port 8000
```

## Tests

```bash
cd backend
uv run pytest
```

## Notes

- The SQLite database is deleted and recreated on every application start, so
  each run begins with a clean database. `database.py` creates the `users`,
  `sessions`, and `documents` tables on startup.
- Authentication uses the standard library only: passwords are hashed with
  `hashlib.pbkdf2_hmac` (per-user salt, constant-time compare) and sessions are
  opaque bearer tokens (`secrets.token_urlsafe`) stored in the `sessions`
  table. No JWT/secret env var is required.
- Saved documents persist `document_type` + `title` + `form_data` (JSON) and are
  re-rendered via the registry on read; the rendered output is never stored.
