"""Week 4 complaint submission and owner-only retrieval."""

import base64
import binascii
import os
from pathlib import Path
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import text

from .auth import current_user
from .db import get_engine
from .locations import resolve

router = APIRouter(prefix="/complaints", tags=["complaints"])
MAX_IMAGE_BYTES = 5 * 1024 * 1024
MEDIA_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
CATEGORIES = {"garbage", "full_bin", "road", "drainage", "streetlight", "other"}


class ComplaintIn(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    demo_city: Literal["ghmc-hyderabad", "vijayawada"] | None = None
    category: str = "other"
    description: str = Field(default="", max_length=2000)
    image_base64: str | None = Field(default=None, max_length=7_100_000)
    image_mime: str | None = None

    @field_validator("category")
    @classmethod
    def valid_category(cls, value: str) -> str:
        if value not in CATEGORIES:
            raise ValueError("Unsupported category")
        return value


def validate_image(payload: ComplaintIn) -> tuple[bytes, str] | None:
    if not payload.image_base64:
        if payload.image_mime:
            raise HTTPException(status_code=422, detail="Image data is missing")
        return None
    if payload.image_mime not in MEDIA_TYPES:
        raise HTTPException(status_code=422, detail="Use a JPEG, PNG, or WebP photo")
    try:
        data = base64.b64decode(payload.image_base64, validate=True)
    except (ValueError, binascii.Error) as exc:
        raise HTTPException(status_code=422, detail="Invalid image data") from exc
    if not data or len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Photo must be 5 MB or smaller")
    valid = (
        payload.image_mime == "image/jpeg" and data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9")
        or payload.image_mime == "image/png" and data.startswith(b"\x89PNG\r\n\x1a\n")
        or payload.image_mime == "image/webp" and data.startswith(b"RIFF") and data[8:12] == b"WEBP"
    )
    if not valid:
        raise HTTPException(status_code=422, detail="Photo format does not match its contents")
    return data, payload.image_mime


def media_root() -> Path:
    configured = os.getenv("CIVICPULSE_MEDIA_DIR")
    return Path(configured).resolve() if configured else Path(__file__).resolve().parents[1] / "data" / "complaint-media"


def complaint_view(connection, complaint_key: str | UUID, reporter_id: str) -> dict:
    row = connection.execute(text("""
        SELECT c.id::text AS id, c.reference_code, c.category, c.description,
               c.status, c.is_demo, c.created_at, ST_Y(c.point) AS lat,
               ST_X(c.point) AS lon, city.slug AS city, ward.code AS ward,
               (SELECT m.id::text FROM complaint_media m WHERE m.complaint_id = c.id LIMIT 1) AS media_id
        FROM complaints c JOIN cities city ON city.id = c.city_id
        LEFT JOIN wards ward ON ward.id = c.ward_id
        WHERE (c.id::text = :key OR c.reference_code = :key)
          AND c.reporter_id = :reporter_id
    """), {"key": str(complaint_key), "reporter_id": reporter_id}).mappings().first()
    if row is None:
        raise HTTPException(status_code=404, detail="Complaint not found")
    events = connection.execute(text("""
        SELECT status, note, created_at FROM complaint_events
        WHERE complaint_id = :id ORDER BY created_at, id
    """), {"id": UUID(row["id"])}).mappings().all()
    return {**dict(row), "events": [dict(event) for event in events]}


@router.post("", status_code=201)
def submit_complaint(payload: ComplaintIn, user: Annotated[dict, Depends(current_user)]) -> dict:
    if user["role"] != "citizen":
        raise HTTPException(status_code=403, detail="Citizen account required")
    image = validate_image(payload)
    if image is None and not payload.description.strip():
        raise HTTPException(status_code=422, detail="Add a photo or description")
    coverage = resolve(payload.lat, payload.lon, payload.demo_city)
    if coverage.coverage == "unsupported":
        raise HTTPException(status_code=403, detail="Reporting is unavailable at this location")
    if coverage.coverage == "demo" and os.getenv("APP_ENV") != "development":
        raise HTTPException(status_code=403, detail="Demo reports are disabled")

    storage_key = f"{uuid4().hex}{MEDIA_TYPES[image[1]]}" if image else None
    path = media_root() / storage_key if storage_key else None
    if path and image:
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as file:
            file.write(image[0])
    try:
        with get_engine().begin() as connection:
            row = connection.execute(text("""
                INSERT INTO complaints
                    (reporter_id, city_id, ward_id, category, description, point, status, is_demo, reference_code)
                SELECT :reporter_id, city.id, ward.id, :category, :description,
                       ST_SetSRID(ST_MakePoint(:lon, :lat), 4326), 'submitted', :is_demo,
                       'CP-' || lpad(nextval('complaint_reference_seq')::text, 6, '0')
                FROM cities city JOIN wards ward ON ward.city_id = city.id
                WHERE city.slug = :city AND ward.code = :ward AND city.active = true
                  AND (
                    (:is_demo = true AND :app_env = 'development' AND ward.is_demo = true)
                    OR
                    (:is_demo = false AND city.boundary_verified = true
                     AND ward.is_demo = false AND city.boundary IS NOT NULL
                     AND ward.boundary IS NOT NULL
                     AND ST_Covers(city.boundary, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326))
                     AND ST_Covers(ward.boundary, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)))
                  )
                RETURNING id
            """), {
                "reporter_id": user["id"], "category": payload.category,
                "description": payload.description.strip() or None,
                "lat": payload.lat, "lon": payload.lon,
                "is_demo": coverage.coverage == "demo",
                "app_env": os.getenv("APP_ENV"),
                "city": coverage.city, "ward": coverage.ward,
            }).first()
            if row is None:
                raise HTTPException(status_code=409, detail="Location changed; confirm it again")
            complaint_id = row[0]
            if image and storage_key:
                connection.execute(text("""
                    INSERT INTO complaint_media (complaint_id, storage_key, mime_type, size_bytes)
                    VALUES (:complaint_id, :storage_key, :mime_type, :size_bytes)
                """), {"complaint_id": complaint_id, "storage_key": storage_key,
                        "mime_type": image[1], "size_bytes": len(image[0])})
            connection.execute(text("""
                INSERT INTO complaint_events (complaint_id, actor_id, status, note)
                VALUES (:complaint_id, :actor_id, 'submitted', NULL)
            """), {"complaint_id": complaint_id, "actor_id": user["id"]})
            result = complaint_view(connection, complaint_id, user["id"])
        return result
    except Exception:
        if path:
            path.unlink(missing_ok=True)
        raise


@router.get("/{complaint_key}")
def get_complaint(complaint_key: str, user: Annotated[dict, Depends(current_user)]) -> dict:
    if len(complaint_key) > 64:
        raise HTTPException(status_code=404, detail="Complaint not found")
    with get_engine().connect() as connection:
        return complaint_view(connection, complaint_key, user["id"])


@router.get("/{complaint_id}/media/{media_id}")
def get_media(complaint_id: UUID, media_id: UUID,
              user: Annotated[dict, Depends(current_user)]) -> Response:
    with get_engine().connect() as connection:
        row = connection.execute(text("""
            SELECT m.storage_key, m.mime_type FROM complaint_media m
            JOIN complaints c ON c.id = m.complaint_id
            WHERE c.id = :complaint_id AND m.id = :media_id AND c.reporter_id = :reporter_id
        """), {"complaint_id": complaint_id, "media_id": media_id,
                "reporter_id": user["id"]}).mappings().first()
    if row is None:
        raise HTTPException(status_code=404, detail="Photo not found")
    path = media_root() / row["storage_key"]
    try:
        data = path.read_bytes()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Photo unavailable") from exc
    return Response(data, media_type=row["mime_type"],
                    headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})
