# Prelegal Backend

FastAPI application that exposes the JSON API and serves the statically built
frontend. Managed with [uv](https://docs.astral.sh/uv/).

## Layout

```
backend/
├── app/
│   ├── main.py       # FastAPI app, API routes, static file serving
│   ├── chat.py       # /api/chat, /api/catalog, /api/render routes
│   ├── documents.py  # Document registry: parse catalog + templates
│   ├── schemas.py    # Request/response models
│   ├── services/     # openrouter (LLM) + chat_fallback (offline)
│   ├── database.py   # Temporary SQLite, recreated on every start
│   └── config.py     # Paths and settings
└── tests/            # pytest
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
  each run begins with a clean database. There are no application tables yet;
  `database.py` is the extension point for future features such as a `users`
  table with real authentication.
