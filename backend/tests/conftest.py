import pytest

from app import database


@pytest.fixture(autouse=True)
def isolated_database(tmp_path, monkeypatch):
    """Point every test at a fresh per-test SQLite file.

    The FastAPI lifespan calls ``init_database()`` on startup, so entering
    ``TestClient(app)`` as a context manager builds the real schema against
    this isolated path instead of the repository database.
    """
    monkeypatch.setattr(database, "DATABASE_PATH", tmp_path / "test.db")
    database.init_database()
    yield
