# AI Prelegal SaaS

**Status: In Progress** — This project is under active development.

## Overview

AI Prelegal SaaS is a web application that lets users draft legal agreements
from templates. This repository contains the V1 technical foundation: a
statically built frontend served by a FastAPI backend, a temporary SQLite
database, and a fake login screen. Product features (currently the Mutual NDA
creator) are layered on top of this foundation.

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS 4 (static export)
- **Backend**: FastAPI, served with Uvicorn, managed by uv
- **Database**: SQLite (temporary, recreated on every start)
- **Packaging**: single Docker container

The frontend is built to a static export and served by FastAPI, so the whole
app runs from one container on http://localhost:8000.

## Quick Start

Requires Docker.

```bash
# macOS
scripts/start-mac.sh
scripts/stop-mac.sh

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh
```

```powershell
# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```

Then open http://localhost:8000. You will land on a login screen — any email
and password (or none) will let you in; there is no real authentication yet.

## Development

### Frontend

```bash
cd frontend
npm install
npm run dev     # http://localhost:3000
npm test
```

### Backend

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
uv run pytest
```

See `backend/README.md` for details.

## Project Structure

```
prelegal/
├── backend/        # FastAPI app, SQLite, tests (uv project)
├── frontend/       # Next.js app (static export)
├── scripts/        # start/stop scripts for macOS, Linux, Windows
├── templates/      # legal document templates
├── Dockerfile      # multi-stage build: frontend export + backend
└── catalog.json    # catalog of available document types
```

## Notes

- The SQLite database is recreated from scratch on every start, so each run
  begins clean. There are no application tables yet; the database layer is the
  foundation for future features such as a `users` table with real
  authentication.
- The login screen is intentionally fake for now: it brings the user into the
  platform without verifying credentials.
