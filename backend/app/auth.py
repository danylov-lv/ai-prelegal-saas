"""Authentication helpers.

Password hashing uses the standard library only (`hashlib.pbkdf2_hmac` with a
per-user random salt and a constant-time comparison). Sessions are opaque
random bearer tokens stored in the `sessions` table. No third-party auth
packages are required.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets

from fastapi import Header, HTTPException, status

from .database import get_connection

PBKDF2_ITERATIONS = 240_000
_HASH_NAME = "sha256"
_SALT_BYTES = 16
_TOKEN_BYTES = 32


def hash_password(password: str) -> tuple[str, str, int]:
    """Return (hash_hex, salt_hex, iterations) for a new password."""
    salt = secrets.token_bytes(_SALT_BYTES)
    derived = hashlib.pbkdf2_hmac(
        _HASH_NAME, password.encode("utf-8"), salt, PBKDF2_ITERATIONS
    )
    return derived.hex(), salt.hex(), PBKDF2_ITERATIONS


def verify_password(
    password: str, salt_hex: str, hash_hex: str, iterations: int
) -> bool:
    """Check a password against a stored salt+hash in constant time."""
    derived = hashlib.pbkdf2_hmac(
        _HASH_NAME, password.encode("utf-8"), bytes.fromhex(salt_hex), iterations
    )
    return hmac.compare_digest(derived.hex(), hash_hex)


# Fixed dummy salt used to spend the same PBKDF2 cost when an email is unknown,
# so login response time does not reveal whether an account exists.
_DUMMY_SALT_HEX = "00" * _SALT_BYTES


def dummy_verify() -> None:
    """Run one PBKDF2 pass to equalise timing for non-existent users."""
    hashlib.pbkdf2_hmac(
        _HASH_NAME, b"", bytes.fromhex(_DUMMY_SALT_HEX), PBKDF2_ITERATIONS
    )


def generate_token() -> str:
    """Return a new opaque session token."""
    return secrets.token_urlsafe(_TOKEN_BYTES)


def get_current_user(authorization: str | None = Header(default=None)) -> dict:
    """Resolve the bearer token in the Authorization header to a user.

    Raises 401 if the header is missing/malformed or the token is unknown.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated.",
        )
    token = authorization[len("Bearer ") :].strip()

    connection = get_connection()
    try:
        row = connection.execute(
            "SELECT u.id AS id, u.email AS email "
            "FROM sessions s JOIN users u ON u.id = s.user_id "
            "WHERE s.token = ?",
            (token,),
        ).fetchone()
    finally:
        connection.close()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )
    return {"id": row["id"], "email": row["email"]}
