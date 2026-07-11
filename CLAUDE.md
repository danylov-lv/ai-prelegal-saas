# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The current implementation includes the V1 technical foundation plus the PL-5 Mutual NDA AI chat: a FastAPI + static frontend stack behind a fake login screen. The chat can use OpenRouter structured responses when `OPENROUTER_API_KEY` is set, and falls back to deterministic local extraction when the key is absent. Real authentication, document persistence, and the remaining document types are not yet implemented.

## Development process

When instructed to build a feature:

1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools

## Technical design

The entire project should be packaged into a Docker container.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SQLLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  
The frontend is statically built (Next.js `output: "export"`) and served via FastAPI from a single container (confirmed working).  
There should be scripts in scripts/ for:

```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```

Backend available at http://localhost:8000

## Color Scheme

- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

## Implementation status

### V1 foundation (PL-4)

The technical foundation is in place. Product features are unchanged apart from an auth guard.

- **Backend** (`backend/`, uv + FastAPI): `GET /api/health`; serves the static frontend export; recreates the temporary SQLite database on startup via a lifespan handler.
  - `app/main.py` — app entry point, API route, static file mount
  - `app/database.py` — temporary SQLite, recreated from scratch on each start; no application tables yet (extension point for the future `users` table and real auth)
  - `app/config.py` — filesystem paths and settings
  - `tests/` — health endpoint and database recreation (pytest)
- **Frontend** (`frontend/`): static export; fake login at `/login` (accepts any input, no verification) with a client-side auth guard on `/`.
  - `src/lib/auth.ts` — localStorage-based fake auth state (extension point for real auth)
  - `src/app/login/page.tsx` — login screen
  - `src/app/page.tsx` — auth guard; Mutual NDA creator otherwise unchanged
- **Packaging**: multi-stage `Dockerfile` (Node static export -> Python/uv backend), single container on `:8000`; `scripts/` start/stop for macOS, Linux, Windows.

### PL-5 Mutual NDA AI chat

The Mutual NDA creator now uses a freeform chat in place of the left-column form. The chat updates the existing `NdaFormData` model so live preview and PDF export continue to use the same rendering pipeline.

- **Backend**: `POST /api/chat` accepts chat history and current `form_data`, then returns an assistant reply, updated `form_data`, completion status, and missing fields.
  - Uses OpenRouter structured responses with model `openrouter/openai/gpt-oss-120b` when `OPENROUTER_API_KEY` is set.
  - Uses deterministic local fallback when `OPENROUTER_API_KEY` is absent; see `docs/ai-chat-fallback.md`.
- **Frontend**: `src/components/AiChat.tsx` drives the chat UI; Enter sends, Shift+Enter inserts a newline.
- **Configuration**: root `.env.example` documents OpenRouter settings.

### Not yet implemented

Real authentication (`users` table, sign up / sign in, password hashing), document persistence, and document types beyond the Mutual NDA.
