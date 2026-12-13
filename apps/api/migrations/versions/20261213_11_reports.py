"""Phase 3A reports."""

# ruff: noqa: E501
from alembic import op

revision = "20261213_11"
down_revision = "20261213_10"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE INDEX sponsorship_event_time ON sponsorship.sponsorship_events(campaign,created_at)
    """)
    op.execute("""
        CREATE VIEW sponsorship.reports WITH (security_barrier=true) AS
        SELECT s.id AS campaign,counts.impressions,counts.clicks,
            round(100.0*counts.clicks/nullif(counts.impressions,0),2) AS ctr,
            (SELECT version FROM sponsorship.active_cards c WHERE c.campaign=s.id LIMIT 1) AS live
        FROM sponsorship.owner_campaigns s CROSS JOIN LATERAL (
            SELECT count(*) FILTER(WHERE kind='impression') AS impressions,
                   count(*) FILTER(WHERE kind='click') AS clicks
            FROM sponsorship.sponsorship_events e WHERE e.campaign=s.id
        ) counts
    """)
    op.execute("""
        GRANT SELECT ON sponsorship.reports TO screely_workflow
    """)


def downgrade() -> None:
    op.execute("""DROP VIEW sponsorship.reports""")
    op.execute("""DROP INDEX sponsorship.sponsorship_event_time""")
