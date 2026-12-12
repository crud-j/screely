"""Restrict migration metadata to the database migration owner."""

from alembic import op

revision = "20261212_02"
down_revision = "20261212_01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE public.alembic_version ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON public.alembic_version FROM PUBLIC, anon, authenticated")


def downgrade() -> None:
    # Migration history remains private when application schema revisions are rolled back.
    pass
