import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text

app = FastAPI(
    title="CivicPulse API",
    version="0.1.0",
    description="Location-aware civic complaint and accountability API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": "civicpulse-api"}


@app.get("/health/db", tags=["system"])
def database_health() -> dict[str, str]:
    database_url = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://civicpulse:civicpulse@localhost:55432/civicpulse",
    )
    engine = create_engine(database_url, pool_pre_ping=True, connect_args={"connect_timeout": 3})
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "ok", "database": "postgresql"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    finally:
        engine.dispose()

