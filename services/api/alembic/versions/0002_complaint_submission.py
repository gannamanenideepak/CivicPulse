"""Complaint IDs, private media and initial timeline.

Revision ID: 0002_complaint_submission
Revises: 0001_base
"""

from alembic import op

revision = "0002_complaint_submission"
down_revision = "0001_base"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE SEQUENCE complaint_reference_seq")
    op.execute("ALTER TABLE complaints ADD COLUMN reference_code text")
    op.execute("UPDATE complaints SET reference_code = 'CP-' || lpad(nextval('complaint_reference_seq')::text, 6, '0')")
    op.execute("ALTER TABLE complaints ALTER COLUMN reference_code SET NOT NULL")
    op.execute("ALTER TABLE complaints ADD CONSTRAINT complaints_reference_code_key UNIQUE (reference_code)")
    op.execute("ALTER TABLE complaints ADD COLUMN is_demo boolean NOT NULL DEFAULT false")
    op.execute("""
        CREATE TABLE complaint_media (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            complaint_id uuid NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
            storage_key text NOT NULL UNIQUE,
            mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
            size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX complaint_media_complaint_idx ON complaint_media (complaint_id)")
    op.execute("""
        CREATE TABLE complaint_events (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            complaint_id uuid NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
            actor_id uuid REFERENCES users(id),
            status text NOT NULL,
            note text,
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX complaint_events_complaint_created_idx ON complaint_events (complaint_id, created_at)")


def downgrade() -> None:
    op.execute("DROP TABLE complaint_events")
    op.execute("DROP TABLE complaint_media")
    op.execute("ALTER TABLE complaints DROP COLUMN is_demo")
    op.execute("ALTER TABLE complaints DROP COLUMN reference_code")
    op.execute("DROP SEQUENCE complaint_reference_seq")
