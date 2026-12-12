"""Add the published application catalog."""

from alembic import op

revision = "20261212_03"
down_revision = "20261212_02"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE ROLE screely_catalog_reader NOLOGIN NOINHERIT")
    op.execute("GRANT screely_catalog_reader TO postgres")
    op.execute("""
        CREATE TABLE public.apps (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            slug varchar(80) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
            name varchar(120) NOT NULL CHECK (btrim(name) <> ''),
            summary varchar(280) NOT NULL CHECK (btrim(summary) <> ''),
            description text NOT NULL CHECK (btrim(description) <> ''),
            status text NOT NULL DEFAULT 'DRAFT' CHECK (
                status IN (
                    'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'PUBLISHED',
                    'REJECTED', 'SUSPENDED', 'ARCHIVED'
                )
            )
        )
    """)
    op.execute("CREATE INDEX apps_published_slug ON public.apps (slug) WHERE status = 'PUBLISHED'")
    op.execute("ALTER TABLE public.apps ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON public.apps FROM PUBLIC, anon, authenticated")
    op.execute("GRANT USAGE ON SCHEMA public TO screely_catalog_reader")
    op.execute(
        "GRANT SELECT (slug, name, summary, description, status) ON public.apps "
        "TO screely_catalog_reader"
    )
    op.execute("""
        CREATE POLICY read_published_apps ON public.apps FOR SELECT TO screely_catalog_reader
        USING (status = 'PUBLISHED')
    """)


def downgrade() -> None:
    op.execute("DROP TABLE public.apps")
    op.execute("REVOKE USAGE ON SCHEMA public FROM screely_catalog_reader")
    op.execute("DROP ROLE screely_catalog_reader")
