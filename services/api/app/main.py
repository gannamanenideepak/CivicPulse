import os
import re
from typing import Annotated

from fastapi import Cookie, Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from .auth import (
    SESSION_COOKIE,
    cookie_options,
    create_session,
    current_user,
    hash_password,
    require_admin,
    token_hash,
    verify_password,
)
from .db import get_engine
from .complaints import router as complaints_router
from .locations import router as locations_router

app = FastAPI(
    title="CivicPulse API",
    version="0.2.0",
    description="Location-aware civic complaint and accountability API",
)
app.include_router(locations_router)
app.include_router(complaints_router)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:3100,http://127.0.0.1:3000,http://127.0.0.1:3100",
    ).split(",")
    if origin.strip()
]


@app.middleware("http")
async def reject_foreign_origin(request: Request, call_next):
    origin = request.headers.get("origin")
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and origin and origin not in allowed_origins:
        return Response(status_code=403)
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


class Credentials(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=12, max_length=128)


def normalized_email(value: str) -> str:
    email = value.strip().lower()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    return email


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": "civicpulse-api"}


@app.get("/health/db", tags=["system"])
def database_health() -> dict[str, str]:
    try:
        with get_engine().connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "ok", "database": "postgresql"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc


@app.post("/auth/register", status_code=201, tags=["auth"])
def register(credentials: Credentials, response: Response) -> dict:
    email = normalized_email(credentials.email)
    try:
        with get_engine().begin() as connection:
            user_id = connection.execute(
                text(
                    "INSERT INTO users (email, password_hash, role) "
                    "VALUES (:email, :password_hash, 'citizen') RETURNING id"
                ),
                {"email": email, "password_hash": hash_password(credentials.password)},
            ).scalar_one()
            token = create_session(connection, user_id)
    except IntegrityError as exc:
        raise HTTPException(status_code=409, detail="Email already registered") from exc
    response.set_cookie(value=token, **cookie_options())
    return {"id": str(user_id), "email": email, "role": "citizen", "preferred_language": "en"}


@app.post("/auth/login", tags=["auth"])
def login(credentials: Credentials, response: Response) -> dict:
    email = normalized_email(credentials.email)
    with get_engine().begin() as connection:
        row = connection.execute(
            text(
                "SELECT id, email, role, preferred_language, password_hash "
                "FROM users WHERE email = :email AND active = true"
            ),
            {"email": email},
        ).mappings().first()
        if row is None or not verify_password(credentials.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        token = create_session(connection, row["id"])
    response.set_cookie(value=token, **cookie_options())
    return {
        "id": str(row["id"]),
        "email": row["email"],
        "role": row["role"],
        "preferred_language": row["preferred_language"],
    }


@app.get("/auth/me", tags=["auth"])
def me(user: Annotated[dict, Depends(current_user)]) -> dict:
    return user


@app.post("/auth/logout", tags=["auth"])
def logout(response: Response, user: Annotated[dict, Depends(current_user)],
           civicpulse_session: str | None = Cookie(default=None)) -> dict[str, str]:
    if civicpulse_session:
        with get_engine().begin() as connection:
            connection.execute(
                text("DELETE FROM auth_sessions WHERE token_hash = :token_hash"),
                {"token_hash": token_hash(civicpulse_session)},
            )
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"status": "signed_out"}


@app.get("/catalog", tags=["catalog"])
def catalog(user: Annotated[dict, Depends(current_user)]) -> dict:
    with get_engine().connect() as connection:
        cities = connection.execute(
            text("SELECT slug, name_en, name_te, boundary_verified FROM cities ORDER BY slug")
        ).mappings().all()
        departments = connection.execute(
            text("SELECT c.slug AS city, d.name_en, d.name_te FROM departments d "
                 "JOIN cities c ON c.id = d.city_id ORDER BY c.slug, d.name_en")
        ).mappings().all()
    return {"cities": [dict(row) for row in cities], "departments": [dict(row) for row in departments]}


@app.get("/admin/summary", tags=["admin"])
def admin_summary(user: Annotated[dict, Depends(current_user)]) -> dict:
    require_admin(user)
    with get_engine().connect() as connection:
        counts = connection.execute(
            text(
                "SELECT "
                "(SELECT count(*) FROM users WHERE role = 'citizen') AS citizens, "
                "(SELECT count(*) FROM cities) AS cities, "
                "(SELECT count(*) FROM wards WHERE is_demo = true) AS demo_wards, "
                "(SELECT count(*) FROM dustbins WHERE is_demo = true) AS demo_bins, "
                "(SELECT count(*) FROM complaints) AS complaints"
            )
        ).mappings().one()
    return dict(counts)
