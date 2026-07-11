# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The current implementation includes the V1 technical foundation, the PL-5 Mutual NDA AI chat, and the PL-6 generic multi-document engine: a FastAPI + static frontend stack behind a fake login screen. All document types in `catalog.json` are supported through a single template-driven engine. The chat can use OpenRouter structured responses when `OPENROUTER_API_KEY` is set, and falls back to a deterministic local field-by-field interview when the key is absent. Real authentication and document persistence are not yet implemented.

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

### PL-6 All document types (generic engine)

The single hardcoded Mutual NDA path is replaced by a generic, template-driven engine that supports every standalone document in `catalog.json` (11 types; the Mutual NDA Cover Page is a sub-part and is skipped).

- **Backend**:
  - `app/documents.py` — the document registry. Loads `catalog.json` + `templates/*.md` once (cached), parses each template into a field schema (the `<span class="X_link">Token</span>` placeholders, deduped by label, grouped by class) and a normalized block list. Provides `evaluate()` (missing fields / completeness) and `render()` (substitute values into blocks, flag empty placeholders, build a cover + signature block).
  - `POST /api/chat` — generic contract: `{messages, document_type, form_data}` in; `{reply, document_type, form_data, is_complete, missing_fields, suggested_document_type}` out. `form_data` is a flat `dict[str, str]` keyed by field key. Completeness is always recomputed server-side.
  - `app/services/openrouter.py` — builds the system prompt and response schema per request. Two phases: selection (no type yet — detect the type, or suggest the closest supported doc for unsupported requests) and collection (extract field values for the chosen doc).
  - `app/services/chat_fallback.py` — generic, document-agnostic field-by-field interview when no API key is set.
  - `GET /api/catalog` — the supported documents; `POST /api/render` — the rendered document for preview/PDF.
- **Frontend**: a catalog picker (`CatalogPicker.tsx`) plus chat-driven selection; `page.tsx` tracks `document_type` + generic `form_data` and remounts the chat on type switch. `DocumentPreview.tsx` (HTML) and `DocumentPdf.tsx` (react-pdf) both iterate the same rendered block structure returned by `/api/render`.

### Not yet implemented

Real authentication (`users` table, sign up / sign in, password hashing) and document persistence.
