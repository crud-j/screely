"""Phase 3A notices."""

# ruff: noqa: E501
from alembic import op

revision = "20261213_12"
down_revision = "20261213_11"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE ROLE screely_jobs NOLOGIN NOINHERIT
    """)
    op.execute("""
        GRANT screely_jobs TO postgres
    """)
    op.execute("""
        GRANT USAGE ON SCHEMA sponsorship TO screely_jobs
    """)
    op.execute("""
        ALTER TABLE sponsorship.notifications ADD COLUMN read_at timestamptz,
         ADD COLUMN due timestamptz DEFAULT now() NOT NULL, ADD COLUMN first_attempt timestamptz,
         ADD COLUMN state text DEFAULT 'READY' NOT NULL CHECK(state IN
           ('READY','QUEUED','SENDING','SENT','SUPPRESSED','REVIEW'))
    """)
    op.execute("""
        CREATE INDEX notification_due ON sponsorship.notifications(due)
         WHERE state IN ('READY','QUEUED','SENDING')
    """)
    op.execute("""
        CREATE TABLE sponsorship.email_logs (
            notice uuid PRIMARY KEY REFERENCES sponsorship.notifications,
            provider_id text UNIQUE NOT NULL, status text NOT NULL, created_at timestamptz DEFAULT now())
    """)
    op.execute("""
        CREATE TABLE sponsorship.delivery_events (
            event_id text PRIMARY KEY, provider_id text NOT NULL, status text NOT NULL,
            created_at timestamptz DEFAULT now())
    """)
    op.execute("""
        CREATE VIEW sponsorship.inbox WITH (security_barrier=true) AS
        SELECT n.id,n.kind,n.created_at,n.read_at,b.campaign,b.id AS placement,b.starts,b.ends,b.status,
          CASE WHEN n.kind='renewal' THEN b.ends-interval '24 hours' ELSE b.deadline END AS deadline
        FROM sponsorship.notifications n JOIN sponsorship.my_bookings b ON n.placement=b.id
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.mark_read(nid uuid) RETURNS boolean LANGUAGE plpgsql
        SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            UPDATE sponsorship.notifications SET read_at=coalesce(read_at,now())
              WHERE id=nid AND id IN (SELECT id FROM sponsorship.inbox);
            RETURN FOUND;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.tick(env text) RETURNS SETOF uuid LANGUAGE plpgsql
        SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            PERFORM sponsorship.reconcile(env);
            PERFORM sponsorship.promote();
            INSERT INTO sponsorship.notifications(placement,kind)
            SELECT p.id,'renewal' FROM sponsorship.sponsorship_placements p
              JOIN sponsorship.subscriptions s ON s.campaign=p.campaign AND NOT s.stopped
              WHERE p.status='PAID' AND now()>=p.ends-interval '192 hours'
                AND now()<p.ends-interval '24 hours'
            ON CONFLICT DO NOTHING;
            INSERT INTO sponsorship.notifications(placement,kind)
              SELECT id,'expired' FROM sponsorship.sponsorship_placements
                WHERE status='PAID' AND ends<=now() ON CONFLICT DO NOTHING;
            UPDATE sponsorship.notifications SET state='REVIEW' WHERE state IN ('QUEUED','SENDING')
              AND first_attempt<=now()-interval '23 hours';
            RETURN QUERY WITH batch AS (
              SELECT id FROM sponsorship.notifications WHERE state IN ('READY','QUEUED','SENDING')
                AND due<=now() ORDER BY due,id LIMIT 20 FOR UPDATE SKIP LOCKED)
            UPDATE sponsorship.notifications n SET state='QUEUED',due=now()+interval '5 minutes'
              FROM batch WHERE n.id=batch.id RETURNING n.id;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.take_notice(nid uuid) RETURNS TABLE(kind text,deadline timestamptz)
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE n sponsorship.notifications; b sponsorship.sponsorship_placements;
        BEGIN
            SELECT * INTO n FROM sponsorship.notifications WHERE id=nid FOR UPDATE;
            IF NOT FOUND OR n.state<>'QUEUED' THEN RETURN; END IF;
            IF n.first_attempt<=now()-interval '23 hours' THEN
                UPDATE sponsorship.notifications SET state='REVIEW' WHERE id=nid;
                RETURN;
            END IF;
            SELECT * INTO b FROM sponsorship.sponsorship_placements WHERE id=n.placement;
            IF (n.kind IN ('offer','declined') AND (b.status<>'HELD' OR b.deadline<=now()))
                OR (n.kind IN ('renewal','paid') AND (b.status<>'PAID' OR b.ends<=now()))
                OR (n.kind='renewal' AND (b.ends<=now()+interval '24 hours'
                  OR EXISTS(SELECT FROM sponsorship.subscriptions WHERE campaign=b.campaign AND stopped)
                  OR EXISTS(SELECT FROM sponsorship.occupied WHERE renewal_of=b.id)))
                OR (n.kind IN ('offer','renewal') AND NOT EXISTS(SELECT FROM sponsorship.eligible
                  WHERE id=b.campaign)) THEN
              UPDATE sponsorship.notifications SET state='SUPPRESSED' WHERE id=nid;
              RETURN;
            END IF;
            UPDATE sponsorship.notifications SET state='SENDING',due=now()+interval '5 minutes',
              first_attempt=coalesce(first_attempt,now()) WHERE id=nid;
            RETURN QUERY SELECT n.kind,CASE WHEN n.kind='renewal' THEN b.ends-interval '24 hours'
                WHEN n.kind IN ('offer','declined') THEN b.deadline ELSE NULL END;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.delivered(nid uuid,remote_id text) RETURNS void
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            UPDATE sponsorship.notifications SET state='SENT' WHERE id=nid AND state='SENDING';
            IF FOUND THEN
              INSERT INTO sponsorship.email_logs(notice,provider_id,status) VALUES(nid,remote_id,'sent');
            END IF;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.delivery_event(eid text,remote_id text,outcome text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            PERFORM 1 FROM sponsorship.email_logs WHERE provider_id=remote_id FOR UPDATE;
            IF NOT FOUND THEN RETURN false; END IF;
            INSERT INTO sponsorship.delivery_events(event_id,provider_id,status)
              VALUES(eid,remote_id,outcome) ON CONFLICT DO NOTHING;
            IF FOUND THEN
              UPDATE sponsorship.email_logs SET status=outcome WHERE provider_id=remote_id
                AND status<>'email.bounced';
            END IF;
            RETURN true;
        END $$
    """)
    op.execute("""
        REVOKE ALL ON ALL FUNCTIONS IN SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        REVOKE ALL ON ALL TABLES IN SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        GRANT SELECT ON sponsorship.inbox TO screely_workflow
    """)
    op.execute("""
        GRANT EXECUTE ON FUNCTION sponsorship.mark_read TO screely_workflow
    """)
    op.execute("""
        GRANT EXECUTE ON FUNCTION sponsorship.tick,sponsorship.take_notice,sponsorship.delivered,
          sponsorship.delivery_event TO screely_jobs
    """)


def downgrade() -> None:
    op.execute(
        """DROP FUNCTION sponsorship.tick,sponsorship.delivery_event,sponsorship.take_notice,sponsorship.delivered,sponsorship.mark_read"""
    )
    op.execute("""DROP VIEW sponsorship.inbox""")
    op.execute("""DROP TABLE sponsorship.email_logs,sponsorship.delivery_events""")
    op.execute(
        """ALTER TABLE sponsorship.notifications DROP COLUMN state,DROP COLUMN first_attempt,DROP COLUMN read_at,DROP COLUMN due"""
    )
    op.execute("""REVOKE USAGE ON SCHEMA sponsorship FROM screely_jobs""")
    op.execute("""DROP ROLE screely_jobs""")
