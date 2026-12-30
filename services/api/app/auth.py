import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Cookie, HTTPException
from sqlalchemy import text

from .db import get_engine

SESSION_COOKIE = "civicpulse_session"
SESSION_DAYS = 7
PBKDF2_ITERATIONS = 310_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, iterations, salt, expected = encoded.split("$")
        if algorithm != "pbkdf2_sha256":
            return False
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt), int(iterations)
        )
        return hmac.compare_digest(actual, bytes.fromhex(expected))
    except (ValueError, TypeError):
        return False


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(connection, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    connection.execute(
        text(
            "INSERT INTO auth_sessions (user_id, token_hash, expires_at) "
            "VALUES (:user_id, :token_hash, :expires_at)"
        ),
        {"user_id": user_id, "token_hash": token_hash(token), "expires_at": expires},
    )
    return token


def cookie_options() -> dict:
    return {
        "key": SESSION_COOKIE,
        "httponly": True,
        "secure": os.getenv("APP_ENV") == "production",
        "samesite": "lax",
        "max_age": SESSION_DAYS * 24 * 60 * 60,
        "path": "/",
    }


def current_user(civicpulse_session: str | None = Cookie(default=None)) -> dict:
    if not civicpulse_session:
        raise HTTPException(status_code=401, detail="Sign in required")
    with get_engine().connect() as connection:
        row = connection.execute(
            text(
                "SELECT u.id, u.email, u.role, u.preferred_language "
                "FROM auth_sessions s JOIN users u ON u.id = s.user_id "
                "WHERE s.token_hash = :token_hash AND s.expires_at > now() "
                "AND u.active = true"
            ),
            {"token_hash": token_hash(civicpulse_session)},
        ).mappings().first()
    if row is None:
        raise HTTPException(status_code=401, detail="Session expired")
    return {
        "id": str(row["id"]),
        "email": row["email"],
        "role": row["role"],
        "preferred_language": row["preferred_language"],
    }


def require_admin(user: dict) -> dict:
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user
