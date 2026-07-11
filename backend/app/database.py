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

    Intentionally empty for now. Future features will add their tables here
    (for example a `users` table once real authentication is implemented).
    """
    # No tables yet. Extension point for V1 features.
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
    return connection
