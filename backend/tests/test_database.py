from app import database


def test_init_database_creates_fresh_file(tmp_path, monkeypatch):
    db_path = tmp_path / "test.db"
    monkeypatch.setattr(database, "DATABASE_PATH", db_path)

    # Seed a stale file to prove it is recreated from scratch.
    db_path.write_text("stale")

    database.init_database()

    assert db_path.exists()
    connection = database.get_connection()
    try:
        tables = connection.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()
    finally:
        connection.close()

    names = {row["name"] for row in tables}
    assert {"users", "sessions", "documents"} <= names
