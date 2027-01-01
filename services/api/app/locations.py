"""Location preview. Only verified municipal polygons can grant real coverage."""

import os
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text

from .db import get_engine

router = APIRouter(prefix="/locations", tags=["locations"])

DEMO_CENTERS = {
    "ghmc-hyderabad": (17.3850, 78.4867),
    "vijayawada": (16.5062, 80.6480),
}


class Point(BaseModel):
    lat: float
    lon: float


class Bin(BaseModel):
    id: str
    lat: float
    lon: float
    status: str
    distance_m: int
    is_demo: bool


class LocationResult(BaseModel):
    coverage: Literal["verified", "demo", "unsupported"]
    city: str | None = None
    city_name_en: str | None = None
    city_name_te: str | None = None
    ward: str | None = None
    ward_name_en: str | None = None
    ward_name_te: str | None = None
    bins: list[Bin] = []
    nearest_bin: Bin | None = None


def demo_enabled() -> bool:
    return os.getenv("APP_ENV") == "development"


@router.get("/demo", response_model=Point)
def demo_point(city: str = Query(...)) -> Point:
    if not demo_enabled():
        raise HTTPException(status_code=404, detail="Demo location is unavailable")
    center = DEMO_CENTERS.get(city)
    if center is None:
        raise HTTPException(status_code=404, detail="Unknown demo city")
    return Point(lat=center[0], lon=center[1])


@router.get("/resolve", response_model=LocationResult)
def resolve(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    demo_city: str | None = Query(default=None),
) -> LocationResult:
    # A caller may claim any coordinates. The server must derive jurisdiction
    # from trusted polygons and must never use a client supplied city for real coverage.
    if demo_city is not None:
        if not demo_enabled():
            raise HTTPException(status_code=404, detail="Demo location is unavailable")
        center = DEMO_CENTERS.get(demo_city)
        if center is None:
            raise HTTPException(status_code=404, detail="Unknown demo city")
        # A moved demo pin stays near its clearly labeled sample center.
        if abs(lat - center[0]) > 0.03 or abs(lon - center[1]) > 0.03:
            return LocationResult(coverage="unsupported")

    point = "ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)"
    with get_engine().connect() as connection:
        if demo_city is None:
            row = connection.execute(
                text(
                    "SELECT c.id AS city_id, c.slug AS city, c.name_en AS city_name_en, "
                    "c.name_te AS city_name_te, w.code AS ward, w.name_en AS ward_name_en, "
                    "w.name_te AS ward_name_te "
                    "FROM cities c JOIN wards w ON w.city_id = c.id "
                    "WHERE c.active = true AND c.boundary_verified = true "
                    "AND c.slug IN ('ghmc-hyderabad', 'vijayawada') "
                    "AND c.boundary IS NOT NULL AND w.boundary IS NOT NULL "
                    "AND w.is_demo = false "
                    f"AND ST_Covers(c.boundary, {point}) AND ST_Covers(w.boundary, {point}) "
                    "LIMIT 1"
                ),
                {"lat": lat, "lon": lon},
            ).mappings().first()
        else:
            row = connection.execute(
                text(
                    "SELECT c.id AS city_id, c.slug AS city, c.name_en AS city_name_en, "
                    "c.name_te AS city_name_te, w.code AS ward, w.name_en AS ward_name_en, "
                    "w.name_te AS ward_name_te "
                    "FROM cities c JOIN wards w ON w.city_id = c.id "
                    "WHERE c.slug = :city AND c.active = true "
                    "AND w.code = 'DEMO-1' AND w.is_demo = true LIMIT 1"
                ),
                {"city": demo_city},
            ).mappings().first()

        if row is None:
            return LocationResult(coverage="unsupported")

        demo = demo_city is not None
        bin_rows = connection.execute(
            text(
                "SELECT b.id::text AS id, ST_Y(b.point) AS lat, ST_X(b.point) AS lon, "
                "b.status, b.is_demo, "
                f"round(ST_Distance(b.point::geography, {point}::geography))::integer AS distance_m "
                "FROM dustbins b WHERE b.city_id = :city_id AND b.active = true "
                "AND b.is_demo = :demo "
                "AND (:demo = true OR (b.status = 'available' AND b.last_verified_at IS NOT NULL)) "
                f"AND ST_DWithin(b.point::geography, {point}::geography, 3000) "
                "ORDER BY distance_m, b.id LIMIT 20"
            ),
            {"lat": lat, "lon": lon, "city_id": row["city_id"], "demo": demo},
        ).mappings().all()

    bins = [Bin(**dict(bin_row)) for bin_row in bin_rows]
    return LocationResult(
        coverage="demo" if demo else "verified",
        city=row["city"], city_name_en=row["city_name_en"], city_name_te=row["city_name_te"],
        ward=row["ward"], ward_name_en=row["ward_name_en"], ward_name_te=row["ward_name_te"],
        bins=bins, nearest_bin=bins[0] if bins else None,
    )
