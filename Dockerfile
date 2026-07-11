# Stage 1: build the static frontend export.
FROM node:22-slim AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
# Use install (not ci) so platform-specific optional deps resolve for the
# container's OS even when the lockfile was generated on a different platform.
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Python backend serving the API and the static frontend.
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app/backend
COPY backend/ ./
RUN uv sync --no-dev
# Place the static export where the app serves it from (config.py STATIC_DIR).
COPY --from=frontend /frontend/out ./static
# Document registry sources (config.py REPO_ROOT = /app): catalog + templates.
COPY catalog.json /app/catalog.json
COPY templates/ /app/templates/

ENV PATH="/app/backend/.venv/bin:$PATH"
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
