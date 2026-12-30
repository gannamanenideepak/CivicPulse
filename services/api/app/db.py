import os
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine


@lru_cache
def get_engine() -> Engine:
    url = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://civicpulse:civicpulse@localhost:55432/civicpulse",
    )
    return create_engine(url, pool_pre_ping=True)
