"""Phase 3A rotation."""

# ruff: noqa: E501
from alembic import op

revision = "20261213_10"
down_revision = "20261213_09"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE VIEW sponsorship.active_cards WITH (security_barrier=true) AS
        SELECT e.id AS campaign,e.version,e.slug,a.name,e.headline,e.image,g.alt,p.id AS placement,
            p.weight,o.environment
        FROM sponsorship.eligible e JOIN public.apps a ON a.id=e.app_id
        JOIN sponsorship.sponsorship_placements p ON p.campaign=e.id
        JOIN sponsorship.entitlements t ON t.placement=p.id
        JOIN sponsorship.payments pay ON pay.id=t.payment AND pay.status='PAID'
        JOIN sponsorship.sponsorship_orders o ON o.id=pay.order_id AND o.placement=p.id
        JOIN discovery.gallery g ON g.id=e.image AND g.app=e.slug
        WHERE p.status='PAID' AND now()>=p.starts AND now()<p.ends
        AND NOT EXISTS(SELECT FROM sponsorship.refunds r WHERE r.payment=pay.id)
    """)
    op.execute("""
        CREATE TABLE sponsorship.sponsorship_events (
            display_id uuid NOT NULL,kind text NOT NULL CHECK(kind IN ('impression','click')),
            placement uuid NOT NULL REFERENCES sponsorship.sponsorship_placements,
            campaign uuid NOT NULL REFERENCES sponsorship.sponsorships,
            version uuid NOT NULL REFERENCES sponsorship.campaign_versions,
            position smallint NOT NULL CHECK(position BETWEEN 1 AND 3),
            created_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY(display_id,kind))
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.record_event(did uuid,event_kind text,pid uuid,vid uuid,pos integer,env text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            INSERT INTO sponsorship.sponsorship_events(display_id,kind,placement,campaign,version,position)
            SELECT did,event_kind,placement,campaign,version,pos FROM sponsorship.active_cards
              WHERE placement=pid AND version=vid AND environment=env
            ON CONFLICT DO NOTHING;
            RETURN FOUND;
        END $$
    """)
    op.execute("""
        REVOKE ALL ON ALL FUNCTIONS IN SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        REVOKE ALL ON ALL TABLES IN SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        GRANT SELECT ON sponsorship.active_cards TO screely_catalog_reader
    """)
    op.execute("""
        GRANT EXECUTE ON FUNCTION sponsorship.record_event TO screely_catalog_reader
    """)


def downgrade() -> None:
    op.execute("""DROP FUNCTION sponsorship.record_event""")
    op.execute("""DROP TABLE sponsorship.sponsorship_events""")
    op.execute("""DROP VIEW sponsorship.active_cards""")
