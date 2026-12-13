"""Hosted sandbox attempts, verified provider events and refund reconciliation."""

# ruff: noqa: E501
from alembic import op

revision = "20261213_13"
down_revision = "20261213_12"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE sponsorship.polar_sessions (
            attempt uuid PRIMARY KEY REFERENCES sponsorship.payments,
            product uuid NOT NULL, checkout uuid UNIQUE, provider_order uuid UNIQUE,
            refund_reason text, refund_actor uuid, checked_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE TABLE sponsorship.polar_events (
            event_id text PRIMARY KEY, attempt uuid NOT NULL REFERENCES sponsorship.polar_sessions,
            outcome text NOT NULL CHECK(outcome IN ('PAID','DECLINED','REFUNDED')),
            received_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE VIEW sponsorship.polar_work AS
        SELECT s.*, t.status, t.order_id, o.environment, o.cents, o.currency,
          b.id AS placement,b.deadline,b.starts,b.ends,b.plan,b.campaign,
          r.created_at AS refunded_at
        FROM sponsorship.polar_sessions s
        JOIN sponsorship.payments t ON t.id=s.attempt
        JOIN sponsorship.sponsorship_orders o ON o.id=t.order_id
        JOIN sponsorship.sponsorship_placements b ON b.id=o.placement
        LEFT JOIN sponsorship.refunds r ON r.payment=t.id
    """)
    op.execute("""
        CREATE VIEW sponsorship.polar_ledger WITH (security_barrier=true) AS
        SELECT attempt, placement, status, refund_reason IS NOT NULL AS refund_pending
        FROM sponsorship.polar_work
        WHERE placement IN (SELECT id FROM sponsorship.my_bookings)
           OR 'administrator' IN (SELECT role FROM workflow.roles)
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.open_polar(pid uuid, token uuid, env text, product_id uuid,
            price integer) RETURNS TABLE(tid uuid, session_id uuid)
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE b sponsorship.my_bookings; payment uuid;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            SELECT * INTO b FROM sponsorship.my_bookings WHERE id=pid;
            IF NOT FOUND OR b.cents<>price OR b.currency<>'USD' OR b.deadline<=now()
               OR b.ends<=now() OR NOT EXISTS(SELECT FROM sponsorship.eligible WHERE id=b.campaign)
               THEN RETURN; END IF;
            IF b.status='PROCESSING' THEN
                RETURN QUERY SELECT attempt,checkout FROM sponsorship.polar_work
                    WHERE placement=pid AND environment=env AND product=product_id
                    AND status='PROCESSING' AND checkout IS NOT NULL;
                RETURN;
            END IF;
            IF b.status<>'HELD' OR EXISTS(SELECT FROM sponsorship.payments WHERE request_key=token)
               THEN RETURN; END IF;
            payment:=sponsorship.checkout(pid,token,env);
            IF payment IS NULL THEN RETURN; END IF;
            INSERT INTO sponsorship.polar_sessions(attempt,product) VALUES(payment,product_id);
            RETURN QUERY SELECT payment,NULL::uuid;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.guard_polar() RETURNS trigger
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            IF TG_TABLE_NAME='simulated_events' THEN
                IF EXISTS(SELECT FROM sponsorship.polar_sessions WHERE attempt=NEW.attempt)
                   THEN RETURN NULL; END IF;
            ELSIF EXISTS(SELECT FROM sponsorship.polar_sessions WHERE attempt=NEW.payment)
              AND NOT EXISTS(SELECT FROM sponsorship.polar_events
                 WHERE attempt=NEW.payment AND outcome='REFUNDED') THEN
                RETURN NULL;
            END IF;
            RETURN NEW;
        END $$
    """)
    for table in ("simulated_events", "refunds"):
        op.execute(
            f"CREATE TRIGGER guard_polar BEFORE INSERT ON sponsorship.{table} FOR EACH ROW EXECUTE FUNCTION sponsorship.guard_polar()"
        )
    op.execute("""
        CREATE FUNCTION sponsorship.request_polar_refund(pid uuid, tid uuid, feedback text, env text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE payment uuid;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            SELECT attempt INTO payment FROM sponsorship.polar_work
              WHERE environment=env AND status='PAID' AND refunded_at IS NULL AND (
              (attempt=tid AND 'administrator' IN (SELECT role FROM workflow.roles) AND length(trim(feedback))>0)
              OR (placement=pid AND starts>now() AND placement IN (SELECT id FROM sponsorship.my_bookings)));
            IF NOT FOUND THEN RETURN false; END IF;
            UPDATE sponsorship.polar_sessions SET refund_actor=workflow.actor(),
                refund_reason=coalesce(feedback,'Owner cancellation'),checked_at=NULL
              WHERE attempt=payment AND refund_reason IS NULL;
            RETURN true;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.resolve_polar(tid uuid, env text, session_id uuid,
          product_id uuid, provider_id uuid, price integer, event text, result text, paid_at timestamptz)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE p sponsorship.polar_work; late boolean;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            SELECT * INTO p FROM sponsorship.polar_work WHERE attempt=tid AND environment=env
               AND product=product_id AND checkout IS NOT DISTINCT FROM session_id
               AND cents=price AND currency='USD';
            IF NOT FOUND OR result NOT IN ('PAID','DECLINED','REFUNDED')
                OR (p.provider_order IS NOT NULL AND p.provider_order IS DISTINCT FROM provider_id)
                OR (result<>'DECLINED' AND (provider_id IS NULL OR session_id IS NULL))
                THEN RETURN false; END IF;
            IF EXISTS(SELECT FROM sponsorship.polar_events WHERE event_id=event)
                THEN RETURN EXISTS(SELECT FROM sponsorship.polar_events WHERE event_id=event
                    AND attempt=tid AND outcome=result); END IF;
            IF p.refunded_at IS NOT NULL OR p.status=result THEN RETURN true; END IF;
            IF p.status<>'PROCESSING' AND result<>'REFUNDED' THEN RETURN false; END IF;
            IF p.status='DECLINED' THEN RETURN false; END IF;
            INSERT INTO sponsorship.polar_events(event_id,attempt,outcome) VALUES(event,tid,result);
            UPDATE sponsorship.polar_sessions SET provider_order=provider_id WHERE attempt=tid;
            IF result='DECLINED' THEN
                UPDATE sponsorship.payments SET status='DECLINED' WHERE id=tid;
                UPDATE sponsorship.sponsorship_placements SET status='HELD' WHERE id=p.placement;
            ELSIF result='REFUNDED' THEN
                UPDATE sponsorship.payments SET status='PAID' WHERE id=tid;
                INSERT INTO sponsorship.refunds(payment,actor,reason)
                  VALUES(tid,coalesce(p.refund_actor,'00000000-0000-0000-0000-000000000000'::uuid),
                    coalesce(p.refund_reason,'Polar sandbox refund'));
                UPDATE sponsorship.sponsorship_placements SET status='REFUNDED' WHERE id=p.placement;
            ELSE
                late:=paid_at IS NULL OR paid_at>=p.deadline OR now()>=p.ends OR
                    NOT EXISTS(SELECT FROM sponsorship.eligible WHERE id=p.campaign);
                UPDATE sponsorship.payments SET status='PAID' WHERE id=tid;
                IF late THEN
                    UPDATE sponsorship.polar_sessions SET refund_reason='Late or ineligible payment',
                        checked_at=NULL WHERE attempt=tid;
                    RETURN true;
                END IF;
                INSERT INTO sponsorship.entitlements(placement,payment) VALUES(p.placement,tid);
                UPDATE sponsorship.sponsorship_placements SET status='PAID' WHERE id=p.placement;
                INSERT INTO sponsorship.subscriptions(campaign,next_plan) VALUES(p.campaign,p.plan)
                    ON CONFLICT(campaign) DO NOTHING;
            END IF;
            INSERT INTO sponsorship.notifications(placement,kind)
              VALUES(p.placement,lower(result)) ON CONFLICT DO NOTHING;
            PERFORM sponsorship.promote();
            RETURN true;
        END $$
    """)
    op.execute("""
        REVOKE ALL ON sponsorship.polar_sessions,sponsorship.polar_events,
          sponsorship.polar_work,sponsorship.polar_ledger FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        REVOKE ALL ON FUNCTION sponsorship.open_polar,sponsorship.guard_polar,
          sponsorship.request_polar_refund,sponsorship.resolve_polar FROM PUBLIC,anon,authenticated
    """)
    op.execute("GRANT SELECT ON sponsorship.polar_ledger TO screely_workflow")
    op.execute(
        "GRANT EXECUTE ON FUNCTION sponsorship.open_polar,sponsorship.request_polar_refund TO screely_workflow"
    )
    op.execute("GRANT SELECT ON sponsorship.polar_work,sponsorship.polar_sessions TO screely_jobs")
    op.execute("GRANT UPDATE(checkout,checked_at) ON sponsorship.polar_sessions TO screely_jobs")
    op.execute("GRANT EXECUTE ON FUNCTION sponsorship.resolve_polar TO screely_jobs")


def downgrade() -> None:
    op.execute("""
        DO $$ BEGIN
            IF EXISTS(SELECT FROM sponsorship.polar_sessions) THEN
                RAISE EXCEPTION 'Keep sandbox order history and roll back the Workers instead';
            END IF;
        END $$
    """)
    for table in ("simulated_events", "refunds"):
        op.execute(f"DROP TRIGGER guard_polar ON sponsorship.{table}")
    op.execute(
        "DROP FUNCTION sponsorship.open_polar,sponsorship.guard_polar,sponsorship.request_polar_refund,sponsorship.resolve_polar"
    )
    op.execute("DROP VIEW sponsorship.polar_ledger,sponsorship.polar_work")
    op.execute("DROP TABLE sponsorship.polar_events,sponsorship.polar_sessions")
