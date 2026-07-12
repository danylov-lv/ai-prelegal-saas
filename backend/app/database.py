"""Temporary SQLite database.

The database is recreated from scratch on every application start, so each
container run begins with a clean state. No application tables exist yet;
this module is the foundation on which future features (for example a users
table with real authentication) will be built.
"""

from __future__ import annotations

import sqlite3

from .config import DATABASE_PATH


def _create_schema(connection: sqlite3.Connection) -> None:
    """Create the initial schema.

    Holds the tables for real authentication (`users`, `sessions`) and
    per-user document history (`documents`). The database is recreated on
    every start, so this runs fresh each time the application boots.
    """
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            iterations INTEGER NOT NULL,
            created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            document_type TEXT NOT NULL,
            title TEXT NOT NULL,
            form_data TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        """
    )
    connection.commit()


def init_database() -> None:
    """Delete any existing database file and create a fresh one."""
    DATABASE_PATH.unlink(missing_ok=True)
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = get_connection()
    try:
        _create_schema(connection)
    finally:
        connection.close()


def get_connection() -> sqlite3.Connection:
    """Open a connection to the SQLite database."""
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection
