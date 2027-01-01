"""Idempotent local demonstration data. Never use as verified municipal data."""

import os

from sqlalchemy import text

from .auth import hash_password
from .db import get_engine


def seed() -> None:
    if os.getenv("APP_ENV", "development") != "development":
        raise SystemExit("Demo seed is disabled outside development")

    cities = [
        ("ghmc-hyderabad", "GHMC Hyderabad", "జీహెచ్ఎంసీ హైదరాబాద్", 78.4867, 17.3850),
        ("vijayawada", "Vijayawada", "విజయవాడ", 80.6480, 16.5062),
    ]
    with get_engine().begin() as connection:
        for slug, name_en, name_te, lon, lat in cities:
            city_id = connection.execute(
                text(
                    "INSERT INTO cities (slug, name_en, name_te) "
                    "VALUES (:slug, :name_en, :name_te) "
                    "ON CONFLICT (slug) DO UPDATE SET name_en = EXCLUDED.name_en, "
                    "name_te = EXCLUDED.name_te RETURNING id"
                ),
                {"slug": slug, "name_en": name_en, "name_te": name_te},
            ).scalar_one()
            ward_id = connection.execute(
                text(
                    "INSERT INTO wards (city_id, code, name_en, name_te, is_demo) "
                    "VALUES (:city_id, 'DEMO-1', 'Demo Ward', 'నమూనా వార్డు', true) "
                    "ON CONFLICT (city_id, code) DO UPDATE SET is_demo = true RETURNING id"
                ),
                {"city_id": city_id},
            ).scalar_one()
            connection.execute(
                text(
                    "INSERT INTO departments (city_id, code, name_en, name_te) "
                    "VALUES (:city_id, 'sanitation-demo', 'Demo Sanitation', 'నమూనా పారిశుద్ధ్యం') "
                    "ON CONFLICT (city_id, code) DO NOTHING"
                ),
                {"city_id": city_id},
            )
            exists = connection.execute(
                text(
                    "SELECT id FROM dustbins WHERE city_id = :city_id AND ward_id = :ward_id "
                    "AND is_demo = true ORDER BY id LIMIT 1"
                ),
                {"city_id": city_id, "ward_id": ward_id},
            ).first()
            # Keep sample bin separate from the issue pin so both are visible.
            sample_lon, sample_lat = lon + 0.0012, lat + 0.0011
            if not exists:
                connection.execute(
                    text(
                        "INSERT INTO dustbins (city_id, ward_id, point, is_demo) "
                        "VALUES (:city_id, :ward_id, "
                        "ST_SetSRID(ST_MakePoint(:lon, :lat), 4326), true)"
                    ),
                    {"city_id": city_id, "ward_id": ward_id, "lon": sample_lon, "lat": sample_lat},
                )
            else:
                connection.execute(
                    text(
                        "UPDATE dustbins SET point = ST_SetSRID(ST_MakePoint(:lon, :lat), 4326) "
                        "WHERE id = :id AND is_demo = true"
                    ),
                    {"id": exists[0], "lon": sample_lon, "lat": sample_lat},
                )

        email = os.getenv("CIVICPULSE_ADMIN_EMAIL", "").strip().lower()
        password = os.getenv("CIVICPULSE_ADMIN_PASSWORD", "")
        if email and password:
            if len(password) < 12:
                raise SystemExit("Admin password must be at least 12 characters")
            connection.execute(
                text(
                    "INSERT INTO users (email, password_hash, role) "
                    "VALUES (:email, :password_hash, 'admin') "
                    "ON CONFLICT (email) DO NOTHING"
                ),
                {"email": email, "password_hash": hash_password(password)},
            )
            print("Demo admin is ready (existing credentials are not overwritten).")
        else:
            print("Set CIVICPULSE_ADMIN_EMAIL and CIVICPULSE_ADMIN_PASSWORD to seed a demo admin.")
    print("Seeded two pilot city records and clearly labeled demo wards, departments, and bins.")
    print("No jurisdiction boundaries are verified or enabled by this seed.")


if __name__ == "__main__":
    seed()
