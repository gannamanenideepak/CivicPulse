"""Week 2 identity and civic catalog schema.

Revision ID: 0001_base
Revises:
"""

from alembic import op

revision = "0001_base"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto")
    op.execute("""
        CREATE TABLE cities (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            slug text NOT NULL UNIQUE,
            name_en text NOT NULL,
            name_te text NOT NULL,
            boundary geometry(MultiPolygon, 4326),
            boundary_verified boolean NOT NULL DEFAULT false,
            active boolean NOT NULL DEFAULT true
        )
    """)
    op.execute("""
        CREATE TABLE wards (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            city_id uuid NOT NULL REFERENCES cities(id),
            code text NOT NULL,
            name_en text NOT NULL,
            name_te text NOT NULL,
            boundary geometry(MultiPolygon, 4326),
            is_demo boolean NOT NULL DEFAULT false,
            UNIQUE (city_id, code)
        )
    """)
    op.execute("""
        CREATE TABLE departments (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            city_id uuid NOT NULL REFERENCES cities(id),
            code text NOT NULL,
            name_en text NOT NULL,
            name_te text NOT NULL,
            active boolean NOT NULL DEFAULT true,
            UNIQUE (city_id, code)
        )
    """)
    op.execute("""
        CREATE TABLE dustbins (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            city_id uuid NOT NULL REFERENCES cities(id),
            ward_id uuid REFERENCES wards(id),
            point geometry(Point, 4326) NOT NULL,
            status text NOT NULL DEFAULT 'unverified'
                CHECK (status IN ('unverified', 'available', 'full', 'damaged', 'missing')),
            last_verified_at timestamptz,
            is_demo boolean NOT NULL DEFAULT false,
            active boolean NOT NULL DEFAULT true
        )
    """)
    op.execute("""
        CREATE TABLE users (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            email text NOT NULL UNIQUE,
            password_hash text NOT NULL,
            role text NOT NULL DEFAULT 'citizen'
                CHECK (role IN ('citizen', 'admin')),
            preferred_language text NOT NULL DEFAULT 'en'
                CHECK (preferred_language IN ('en', 'te')),
            active boolean NOT NULL DEFAULT true,
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE auth_sessions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash text NOT NULL UNIQUE,
            expires_at timestamptz NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE TABLE complaints (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            reporter_id uuid NOT NULL REFERENCES users(id),
            city_id uuid NOT NULL REFERENCES cities(id),
            ward_id uuid REFERENCES wards(id),
            department_id uuid REFERENCES departments(id),
            category text NOT NULL,
            description text,
            point geometry(Point, 4326) NOT NULL,
            priority text NOT NULL DEFAULT 'normal',
            status text NOT NULL DEFAULT 'submitted',
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX cities_boundary_gix ON cities USING gist (boundary)")
    op.execute("CREATE INDEX wards_boundary_gix ON wards USING gist (boundary)")
    op.execute("CREATE INDEX dustbins_point_gix ON dustbins USING gist (point)")
    op.execute("CREATE INDEX complaints_point_gix ON complaints USING gist (point)")
    op.execute("CREATE INDEX complaints_status_created_idx ON complaints (status, created_at)")
    op.execute("CREATE INDEX auth_sessions_user_idx ON auth_sessions (user_id)")
    op.execute("CREATE INDEX auth_sessions_expires_idx ON auth_sessions (expires_at)")


def downgrade() -> None:
    op.execute("DROP TABLE complaints")
    op.execute("DROP TABLE auth_sessions")
    op.execute("DROP TABLE users")
    op.execute("DROP TABLE dustbins")
    op.execute("DROP TABLE departments")
    op.execute("DROP TABLE wards")
    op.execute("DROP TABLE cities")
