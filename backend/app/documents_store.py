"""Persistence for per-user saved documents.

Documents are stored as `document_type` + `title` + `form_data` (JSON). The
rendered output is never stored; it is re-rendered from the registry on read,
keeping a single source of truth.
"""

from __future__ import annotations

import json
import time

from .database import get_connection


def create_document(
    user_id: int, document_type: str, title: str, form_data: dict[str, str]
) -> dict:
    created_at = int(time.time())
    connection = get_connection()
    try:
        cursor = connection.execute(
            "INSERT INTO documents (user_id, document_type, title, form_data, created_at) "
            "VALUES (?, ?, ?, ?, ?)",
            (user_id, document_type, title, json.dumps(form_data), created_at),
        )
        connection.commit()
        doc_id = int(cursor.lastrowid)
    finally:
        connection.close()

    return {
        "id": doc_id,
        "title": title,
        "document_type": document_type,
        "created_at": created_at,
    }


def list_documents(user_id: int) -> list[dict]:
    connection = get_connection()
    try:
        rows = connection.execute(
            "SELECT id, title, document_type, created_at FROM documents "
            "WHERE user_id = ? ORDER BY created_at DESC, id DESC",
            (user_id,),
        ).fetchall()
    finally:
        connection.close()

    return [
        {
            "id": row["id"],
            "title": row["title"],
            "document_type": row["document_type"],
            "created_at": row["created_at"],
        }
        for row in rows
    ]


def get_document(user_id: int, doc_id: int) -> dict | None:
    connection = get_connection()
    try:
        row = connection.execute(
            "SELECT id, title, document_type, form_data, created_at FROM documents "
            "WHERE id = ? AND user_id = ?",
            (doc_id, user_id),
        ).fetchone()
    finally:
        connection.close()

    if row is None:
        return None

    return {
        "id": row["id"],
        "title": row["title"],
        "document_type": row["document_type"],
        "form_data": json.loads(row["form_data"]),
        "created_at": row["created_at"],
    }
