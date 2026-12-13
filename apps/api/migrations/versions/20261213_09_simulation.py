"""Phase 3A simulation."""

# ruff: noqa: E501
from alembic import op

revision = "20261213_09"
down_revision = "20261213_08"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE sponsorship.sponsorship_orders (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            placement uuid NOT NULL UNIQUE REFERENCES sponsorship.sponsorship_placements,
            environment text NOT NULL CHECK(environment IN ('local-db','staging','ci')),
            cents integer NOT NULL CHECK(cents>0),currency text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE TABLE sponsorship.payments (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            order_id uuid NOT NULL REFERENCES sponsorship.sponsorship_orders,
            request_key uuid UNIQUE NOT NULL,
            status text NOT NULL CHECK(status IN ('PROCESSING','DECLINED','PAID')),
            created_at timestamptz NOT NULL DEFAULT clock_timestamp())
    """)
    op.execute("""
        CREATE UNIQUE INDEX one_payment ON sponsorship.payments(order_id) WHERE status<>'DECLINED'
    """)
    op.execute("""
        CREATE TABLE sponsorship.simulated_events (
            id uuid PRIMARY KEY, attempt uuid UNIQUE NOT NULL REFERENCES sponsorship.payments,
            result text NOT NULL CHECK(result IN ('PAID','DECLINED')), actor uuid NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE TABLE sponsorship.payment_events (
            provider text NOT NULL DEFAULT 'simulated' CHECK(provider='simulated'),
            environment text NOT NULL,event_id uuid NOT NULL,
            attempt uuid UNIQUE NOT NULL REFERENCES sponsorship.payments, result text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY(provider,environment,event_id))
    """)
    op.execute("""
        CREATE TABLE sponsorship.subscriptions (
            campaign uuid PRIMARY KEY REFERENCES sponsorship.sponsorships,
            next_plan text NOT NULL REFERENCES sponsorship.pricing_plans,
            stopped boolean NOT NULL DEFAULT false)
    """)
    op.execute("""
        CREATE TABLE sponsorship.entitlements (
            placement uuid PRIMARY KEY REFERENCES sponsorship.sponsorship_placements,
            payment uuid UNIQUE NOT NULL REFERENCES sponsorship.payments,
            confirmed_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE TABLE sponsorship.refunds (
            payment uuid PRIMARY KEY REFERENCES sponsorship.payments,
            actor uuid NOT NULL, reason text NOT NULL CHECK(length(btrim(reason))>0),
            created_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE TABLE sponsorship.reconciliation_runs (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid, repaired integer NOT NULL,
            unresolved integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now())
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.quote_renewal() RETURNS trigger LANGUAGE plpgsql
        SET search_path='' AS $$
        DECLARE tier text;
        BEGIN
            SELECT next_plan INTO tier FROM sponsorship.subscriptions
              WHERE campaign=NEW.campaign AND NOT stopped;
            IF FOUND THEN
              SELECT plan,weight,cents,currency INTO NEW.plan,NEW.weight,NEW.cents,NEW.currency
                FROM sponsorship.pricing_plans WHERE plan=tier;
            END IF;
            RETURN NEW;
        END $$
    """)
    op.execute("""
        CREATE TRIGGER renewal_quote BEFORE INSERT ON sponsorship.sponsorship_placements
            FOR EACH ROW WHEN (NEW.renewal_of IS NOT NULL) EXECUTE FUNCTION sponsorship.quote_renewal()
    """)
    op.execute("""
        CREATE VIEW sponsorship.receipts WITH (security_barrier=true) AS
        SELECT b.*,o.id AS order_id,t.id AS attempt,t.status AS payment_status,
            o.environment,r.created_at AS refunded_at,s.next_plan,s.stopped
        FROM sponsorship.my_bookings b
        LEFT JOIN sponsorship.sponsorship_orders o ON o.placement=b.id
        LEFT JOIN LATERAL (SELECT * FROM sponsorship.payments WHERE order_id=o.id
            ORDER BY created_at DESC,id LIMIT 1) t ON true
        LEFT JOIN sponsorship.refunds r ON r.payment=t.id
        LEFT JOIN sponsorship.subscriptions s ON s.campaign=b.campaign
    """)
    op.execute("""
        CREATE VIEW sponsorship.admin_payments WITH (security_barrier=true) AS
        SELECT p.id,p.order_id,p.status,p.created_at,o.environment,o.cents,o.currency,o.placement,
            r.created_at AS refunded_at, e.result AS simulated
        FROM sponsorship.payments p JOIN sponsorship.sponsorship_orders o ON o.id=p.order_id
        LEFT JOIN sponsorship.refunds r ON r.payment=p.id
        LEFT JOIN sponsorship.simulated_events e ON e.attempt=p.id
        WHERE 'administrator' IN (SELECT role FROM workflow.roles)
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.checkout(pid uuid,token uuid,env text)
        RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE b sponsorship.my_bookings; ref uuid; attempt uuid;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            SELECT * INTO b FROM sponsorship.my_bookings WHERE id=pid;
            IF NOT FOUND THEN RETURN NULL; END IF;
            SELECT t.id INTO attempt FROM sponsorship.payments t JOIN sponsorship.sponsorship_orders o
              ON o.id=t.order_id WHERE t.request_key=token AND o.placement=pid AND o.environment=env;
            IF FOUND THEN RETURN attempt; END IF;
            IF b.status<>'HELD' OR b.deadline<=now() OR b.ends<=now()
              OR NOT EXISTS(SELECT FROM sponsorship.eligible WHERE id=b.campaign)
              OR EXISTS(SELECT FROM sponsorship.payments WHERE request_key=token)
              THEN RETURN NULL; END IF;
            INSERT INTO sponsorship.sponsorship_orders(placement,environment,cents,currency)
              VALUES(pid,env,b.cents,b.currency) ON CONFLICT DO NOTHING;
            SELECT id INTO ref FROM sponsorship.sponsorship_orders WHERE placement=pid
              AND environment=env AND cents=b.cents AND currency=b.currency;
            IF NOT FOUND THEN RETURN NULL; END IF;
            INSERT INTO sponsorship.payments(order_id,request_key,status)
              VALUES(ref,token,'PROCESSING') RETURNING id INTO attempt;
            UPDATE sponsorship.sponsorship_placements SET status='PROCESSING' WHERE id=pid;
            RETURN attempt;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.simulate(tid uuid,event uuid,decision text,env text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            IF NOT EXISTS(SELECT FROM sponsorship.admin_payments WHERE id=tid AND environment=env
                AND status='PROCESSING') THEN RETURN false; END IF;
            INSERT INTO sponsorship.simulated_events(id,attempt,result,actor)
              VALUES(event,tid,decision,workflow.actor()) ON CONFLICT DO NOTHING;
            RETURN EXISTS(SELECT FROM sponsorship.simulated_events WHERE attempt=tid AND id=event
                AND result=decision);
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.settle(env text,event uuid,tid uuid,ref uuid,
            cost integer,cur text,decision text) RETURNS boolean
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE b sponsorship.sponsorship_placements;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            SELECT p.* INTO b FROM sponsorship.simulated_events e
              JOIN sponsorship.payments t ON t.id=e.attempt
              JOIN sponsorship.sponsorship_orders o ON o.id=t.order_id
              JOIN sponsorship.sponsorship_placements p ON p.id=o.placement
              WHERE e.id=event AND e.result=decision AND t.id=tid AND o.id=ref
                AND o.cents=cost AND o.currency=cur AND o.environment=env;
            IF NOT FOUND THEN RETURN false; END IF;
            IF EXISTS(SELECT FROM sponsorship.payment_events WHERE event_id=event
                AND environment=env AND attempt=tid AND result=decision) THEN RETURN true; END IF;
            IF b.status<>'PROCESSING' THEN RETURN false; END IF;
            UPDATE sponsorship.payments SET status=decision WHERE id=tid AND status='PROCESSING';
            IF NOT FOUND THEN RETURN false; END IF;
            INSERT INTO sponsorship.payment_events(environment,event_id,attempt,result)
              VALUES(env,event,tid,decision);
            IF decision='PAID' THEN
              UPDATE sponsorship.sponsorship_placements SET status='PAID' WHERE id=b.id;
              INSERT INTO sponsorship.entitlements(placement,payment) VALUES(b.id,tid);
              INSERT INTO sponsorship.subscriptions(campaign,next_plan) VALUES(b.campaign,b.plan)
                ON CONFLICT(campaign) DO NOTHING;
            ELSE
              UPDATE sponsorship.sponsorship_placements SET status='HELD' WHERE id=b.id;
            END IF;
            INSERT INTO sponsorship.notifications(placement,kind)
              VALUES(b.id,lower(decision)) ON CONFLICT DO NOTHING;
            PERFORM sponsorship.promote();
            RETURN true;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.reconcile(env text) RETURNS integer
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE item record; repaired int:=0;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            FOR item IN SELECT e.*,o.cents,o.currency,o.id AS ref
              FROM sponsorship.simulated_events e JOIN sponsorship.payments p ON e.attempt=p.id
              JOIN sponsorship.sponsorship_orders o ON p.order_id=o.id
              WHERE p.status='PROCESSING' AND o.environment=env ORDER BY e.created_at LIMIT 50 LOOP
              IF sponsorship.settle(env,item.id,item.attempt,item.ref,item.cents,item.currency,item.result)
                THEN repaired:=repaired+1; END IF;
            END LOOP;
            INSERT INTO sponsorship.reconciliation_runs(actor,repaired,unresolved)
              SELECT workflow.actor(),repaired,count(*) FROM sponsorship.payments p
              JOIN sponsorship.sponsorship_orders o ON p.order_id=o.id WHERE p.status='PROCESSING'
                AND o.environment=env AND p.created_at<now()-interval '15 minutes';
            RETURN repaired;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.admin_reconcile(env text) RETURNS integer
        LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
        SELECT sponsorship.reconcile(env) WHERE 'administrator' IN (SELECT role FROM workflow.roles)
        $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.subscription_change(cid uuid,tier text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            UPDATE sponsorship.subscriptions SET next_plan=coalesce(tier,next_plan),stopped=tier IS NULL
              WHERE campaign=cid AND campaign IN (SELECT id FROM sponsorship.owner_campaigns)
              AND (tier IS NULL OR tier IN (SELECT plan FROM sponsorship.pricing_plans));
            RETURN FOUND;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.cancel_term(pid uuid,tid uuid,feedback text)
        RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE b sponsorship.sponsorship_placements; admin boolean:=tid IS NOT NULL;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            IF admin THEN
              SELECT placement INTO pid FROM sponsorship.admin_payments
                WHERE id=tid AND status='PAID' AND length(trim(feedback))>0;
            ELSIF NOT EXISTS(SELECT FROM sponsorship.my_bookings WHERE id=pid) THEN
              RETURN NULL;
            END IF;
            SELECT * INTO b FROM sponsorship.sponsorship_placements WHERE id=pid;
            IF NOT FOUND THEN RETURN NULL; END IF;
            IF b.status IN ('CANCELLED','REFUNDED') THEN RETURN b.status; END IF;
            IF b.status IN ('WAITING','HELD') THEN
              UPDATE sponsorship.sponsorship_placements SET status='CANCELLED' WHERE id=pid;
              PERFORM sponsorship.promote();
              RETURN 'CANCELLED';
            END IF;
            IF b.status<>'PAID' THEN RETURN NULL; END IF;
            IF NOT admin AND now()>=b.starts THEN
              UPDATE sponsorship.subscriptions SET stopped=true WHERE campaign=b.campaign;
              RETURN 'ENDS_AS_SCHEDULED';
            END IF;
            INSERT INTO sponsorship.refunds(payment,actor,reason)
              SELECT payment,workflow.actor(),CASE WHEN admin THEN feedback ELSE 'Owner cancellation' END
              FROM sponsorship.entitlements WHERE placement=pid;
            IF NOT FOUND THEN RETURN NULL; END IF;
            UPDATE sponsorship.sponsorship_placements SET status='REFUNDED' WHERE id=pid;
            INSERT INTO sponsorship.notifications(placement,kind) VALUES(pid,'refunded');
            PERFORM sponsorship.promote();
            RETURN 'REFUNDED';
        END $$
    """)
    op.execute("""
        REVOKE ALL ON ALL FUNCTIONS IN SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        REVOKE ALL ON ALL TABLES IN SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        GRANT SELECT ON sponsorship.receipts,sponsorship.admin_payments TO screely_workflow
    """)
    op.execute("""
        GRANT EXECUTE ON FUNCTION sponsorship.checkout,sponsorship.simulate,sponsorship.settle,
         sponsorship.admin_reconcile,sponsorship.subscription_change,sponsorship.cancel_term
         TO screely_workflow
    """)


def downgrade() -> None:
    op.execute("""DROP TRIGGER renewal_quote ON sponsorship.sponsorship_placements""")
    op.execute(
        """DROP FUNCTION sponsorship.checkout,sponsorship.simulate,sponsorship.admin_reconcile,sponsorship.reconcile,sponsorship.settle,sponsorship.subscription_change,sponsorship.cancel_term,sponsorship.quote_renewal"""
    )
    op.execute("""DROP VIEW sponsorship.receipts,sponsorship.admin_payments""")
    op.execute(
        """DROP TABLE sponsorship.refunds,sponsorship.reconciliation_runs,sponsorship.entitlements,sponsorship.subscriptions,sponsorship.payment_events,sponsorship.simulated_events,sponsorship.payments,sponsorship.sponsorship_orders"""
    )
