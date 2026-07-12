from __future__ import annotations

import re
import time

import sqlite3

from fastapi import APIRouter, Depends, Header, HTTPException, Response, status

from .auth import (
    dummy_verify,
    generate_token,
    get_current_user,
    hash_password,
    verify_password,
)
from .database import get_connection
from .schemas import AuthResponse, LoginRequest, SignupRequest, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _create_session(connection: sqlite3.Connection, user_id: int) -> str:
    token = generate_token()
    connection.execute(
        "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
        (token, user_id, int(time.time())),
    )
    connection.commit()
    return token


@router.post(
    "/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED
)
def signup(request: SignupRequest) -> AuthResponse:
    email = _normalize_email(request.email)
    if not _EMAIL_RE.match(email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter a valid email address.",
        )

    hash_hex, salt_hex, iterations = hash_password(request.password)

    connection = get_connection()
    try:
        try:
            cursor = connection.execute(
                "INSERT INTO users (email, password_hash, salt, iterations, created_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (email, hash_hex, salt_hex, iterations, int(time.time())),
            )
        except sqlite3.IntegrityError as exc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            ) from exc
        connection.commit()
        user_id = int(cursor.lastrowid)
        token = _create_session(connection, user_id)
    finally:
        connection.close()

    return AuthResponse(token=token, user=UserOut(id=user_id, email=email))


@router.post("/login", response_model=AuthResponse)
def login(request: LoginRequest) -> AuthResponse:
    email = _normalize_email(request.email)

    connection = get_connection()
    try:
        row = connection.execute(
            "SELECT id, email, password_hash, salt, iterations FROM users "
            "WHERE email = ?",
            (email,),
        ).fetchone()

        if row is None:
            # Spend the same hashing cost as a real check so timing does not
            # reveal whether the email is registered.
            dummy_verify()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        if not verify_password(
            request.password, row["salt"], row["password_hash"], row["iterations"]
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        token = _create_session(connection, row["id"])
    finally:
        connection.close()

    return AuthResponse(
        token=token, user=UserOut(id=row["id"], email=row["email"])
    )


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    authorization: str | None = Header(default=None),
    user: dict = Depends(get_current_user),
) -> Response:
    # get_current_user has validated the bearer token; delete exactly that session.
    token = authorization[len("Bearer ") :].strip()
    connection = get_connection()
    try:
        connection.execute("DELETE FROM sessions WHERE token = ?", (token,))
        connection.commit()
    finally:
        connection.close()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(get_current_user)) -> UserOut:
    return UserOut(id=user["id"], email=user["email"])
