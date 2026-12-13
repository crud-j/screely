"""Phase 3A reservations."""

# ruff: noqa: E501
from alembic import op

revision = "20261213_08"
down_revision = "20261213_07"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE sponsorship.sponsorship_slots (
            catalog boolean PRIMARY KEY DEFAULT true CHECK(catalog),
            capacity smallint NOT NULL DEFAULT 9 CHECK(capacity=9))
    """)
    op.execute("""
        INSERT INTO sponsorship.sponsorship_slots DEFAULT VALUES
    """)
    op.execute("""
        CREATE TABLE sponsorship.sponsorship_placements (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            ordinal bigint GENERATED ALWAYS AS IDENTITY,
            campaign uuid NOT NULL, app_id bigint NOT NULL,
            FOREIGN KEY(campaign,app_id) REFERENCES sponsorship.sponsorships(id,app_id),
            request_key uuid UNIQUE NOT NULL,
            starts timestamptz NOT NULL, ends timestamptz NOT NULL CHECK(ends>starts),
            renewal_of uuid REFERENCES sponsorship.sponsorship_placements,
            plan text NOT NULL REFERENCES sponsorship.pricing_plans, cents integer NOT NULL,
            currency text NOT NULL, weight integer NOT NULL,
            deadline timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
            status text NOT NULL CHECK(status IN ('WAITING','HELD','PROCESSING','PAID',
              'CANCELLED','REFUNDED','EXPIRED')),
            CHECK(status NOT IN ('HELD','PROCESSING','PAID') OR deadline IS NOT NULL))
    """)
    op.execute("""
        CREATE INDEX placement_period ON sponsorship.sponsorship_placements
            USING gist(tstzrange(starts,ends,'[)'))
    """)
    op.execute("""
        CREATE INDEX placement_app ON sponsorship.sponsorship_placements(app_id,starts)
    """)
    op.execute("""
        CREATE INDEX placement_deadlines ON sponsorship.sponsorship_placements(status,deadline)
    """)
    op.execute("""
        CREATE INDEX placement_queue ON sponsorship.sponsorship_placements(ordinal) WHERE status='WAITING'
    """)
    op.execute("""
        CREATE UNIQUE INDEX one_queue_entry ON sponsorship.sponsorship_placements(app_id,starts)
            WHERE status='WAITING'
    """)
    op.execute("""
        CREATE TABLE sponsorship.notifications (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            placement uuid NOT NULL REFERENCES sponsorship.sponsorship_placements,
            kind text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
            UNIQUE(placement,kind))
    """)
    op.execute("""
        CREATE VIEW sponsorship.eligible AS
        SELECT s.*,a.slug,v.headline,v.image,v.id AS version
        FROM sponsorship.sponsorships s
        JOIN workflow.verified_apps a ON a.id=s.app_id AND a.developer_slug=s.developer
        JOIN sponsorship.campaign_versions v ON v.campaign=s.id AND v.status='APPROVED'
        JOIN discovery.gallery g ON g.id=v.image AND g.app=a.slug
    """)
    op.execute("""
        CREATE VIEW sponsorship.occupied AS
        SELECT * FROM sponsorship.sponsorship_placements
        WHERE status IN ('PROCESSING','PAID') OR (status='HELD' AND deadline>now())
    """)
    op.execute("""
        CREATE VIEW sponsorship.my_bookings WITH (security_barrier=true) AS
        SELECT p.id,p.campaign,p.starts,p.ends,p.plan,p.cents,p.currency,p.deadline,p.renewal_of,
            CASE WHEN (p.status='HELD' AND p.deadline<=now())
              OR (p.status IN ('PAID','WAITING') AND p.ends<=now()) THEN 'EXPIRED'
              ELSE p.status END AS status,
            p.status='PAID' AND now()>=p.ends-interval '192 hours'
              AND now()<p.ends-interval '24 hours' AS renewable
        FROM sponsorship.sponsorship_placements p JOIN sponsorship.owner_campaigns c
            ON p.campaign=c.id
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.capacity_check(app bigint,first_at timestamptz,last_at timestamptz,
            renewing boolean) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
        WITH relevant AS (
          SELECT * FROM sponsorship.occupied WHERE tstzrange(starts,ends,'[)')
            && tstzrange(first_at,last_at,'[)')
        ), priority AS (
          SELECT p.ends AS starts,p.ends+interval '1 month' AS ends
          FROM sponsorship.occupied p WHERE NOT renewing AND p.status='PAID'
            AND now()>=p.ends-interval '192 hours' AND now()<p.ends-interval '24 hours'
            AND p.ends<last_at AND p.ends+interval '1 month'>first_at
            AND NOT EXISTS(SELECT FROM sponsorship.occupied child WHERE child.renewal_of=p.id)
        ), moments AS (
          SELECT first_at AS t UNION SELECT starts FROM relevant WHERE starts>first_at
          UNION SELECT starts FROM priority WHERE starts>first_at
        )
        SELECT CASE
          WHEN EXISTS(SELECT FROM relevant WHERE app_id=app) THEN 'APP_BOOKING_OVERLAP'
          WHEN EXISTS(SELECT FROM moments m WHERE (SELECT count(*) FROM relevant
            WHERE starts<=m.t AND ends>m.t)>=(SELECT capacity FROM sponsorship.sponsorship_slots))
            THEN 'FULL'
          WHEN NOT renewing AND EXISTS(SELECT FROM moments m WHERE
            (SELECT count(*) FROM relevant WHERE starts<=m.t AND ends>m.t)
            + (SELECT count(*) FROM priority WHERE starts<=m.t AND ends>m.t)
            >=(SELECT capacity FROM sponsorship.sponsorship_slots))
            THEN 'PRIORITY'
          ELSE 'AVAILABLE' END
        $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.promote() RETURNS void LANGUAGE plpgsql SECURITY DEFINER
            SET search_path='' SET timezone='UTC' AS $$
        DECLARE item sponsorship.sponsorship_placements;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            WITH expired AS (
              UPDATE sponsorship.sponsorship_placements SET status='EXPIRED'
               WHERE (status='HELD' AND deadline<=now()) OR (status='WAITING' AND ends<=now())
               RETURNING id)
            INSERT INTO sponsorship.notifications(placement,kind) SELECT id,'expired' FROM expired
                ON CONFLICT DO NOTHING;
            FOR item IN SELECT p.* FROM sponsorship.sponsorship_placements p
                JOIN sponsorship.eligible e ON e.id=p.campaign
                WHERE p.status='WAITING' ORDER BY ordinal LOOP
              IF sponsorship.capacity_check(item.app_id,item.starts,item.ends,false)='AVAILABLE' THEN
                UPDATE sponsorship.sponsorship_placements SET status='HELD',deadline=now()+interval '24 hours'
                  WHERE id=item.id;
                INSERT INTO sponsorship.notifications(placement,kind) VALUES(item.id,'offer');
              END IF;
            END LOOP;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.availability(cid uuid,instant timestamptz)
        RETURNS text LANGUAGE sql SECURITY DEFINER SET search_path='' SET timezone='UTC' AS $$
        SELECT sponsorship.capacity_check(app_id,instant,instant+interval '1 month',false)
        FROM sponsorship.owner_campaigns WHERE id=cid
        $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.reserve(cid uuid,instant timestamptz,parent uuid,
            token uuid,wait_if_full boolean) RETURNS text LANGUAGE plpgsql SECURITY DEFINER
            SET search_path='' SET timezone='UTC' AS $$
        DECLARE c sponsorship.eligible; old sponsorship.sponsorship_placements;
                result uuid; finish timestamptz; available text;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            IF parent IS NOT NULL THEN
              SELECT p.* INTO old FROM sponsorship.sponsorship_placements p
                JOIN sponsorship.owner_campaigns s ON s.id=p.campaign WHERE p.id=parent;
              IF NOT FOUND THEN RETURN 'MISSING'; END IF;
              cid:=old.campaign;
              instant:=old.ends;
            END IF;
            SELECT * INTO c FROM sponsorship.eligible WHERE id=cid
              AND id IN (SELECT id FROM sponsorship.owner_campaigns);
            IF NOT FOUND THEN RETURN 'MISSING'; END IF;
            SELECT id INTO result FROM sponsorship.sponsorship_placements WHERE request_key=token
                AND campaign=cid AND starts=instant AND renewal_of IS NOT DISTINCT FROM parent;
            IF FOUND THEN RETURN result::text; END IF;
            IF EXISTS(SELECT FROM sponsorship.sponsorship_placements WHERE request_key=token)
                THEN RETURN 'CONFLICT'; END IF;
            IF parent IS NOT NULL AND (old.status<>'PAID' OR now()<old.ends-interval '192 hours'
               OR now()>=old.ends-interval '24 hours') THEN RETURN 'WINDOW_CLOSED'; END IF;
            IF instant IS NULL OR instant<now() OR NOT isfinite(instant) THEN RETURN 'INVALID_DATE'; END IF;
            PERFORM sponsorship.promote();
            finish:=instant+interval '1 month';
            available:=sponsorship.capacity_check(c.app_id,instant,finish,parent IS NOT NULL);
            IF available='APP_BOOKING_OVERLAP' OR (available<>'AVAILABLE' AND NOT wait_if_full)
               THEN RETURN available; END IF;
            IF EXISTS(SELECT FROM sponsorship.sponsorship_placements WHERE app_id=c.app_id
                AND starts=instant AND status='WAITING') THEN RETURN 'ALREADY_WAITING'; END IF;
            INSERT INTO sponsorship.sponsorship_placements(campaign,app_id,request_key,starts,ends,
              renewal_of,plan,cents,currency,weight,status,deadline)
            SELECT cid,c.app_id,token,instant,finish,parent,plan,cents,currency,weight,
              CASE WHEN available='AVAILABLE' THEN 'HELD' ELSE 'WAITING' END,
              CASE WHEN available='AVAILABLE' THEN now()+interval '24 hours' END
            FROM sponsorship.pricing_plans WHERE plan=c.plan RETURNING id INTO result;
            IF available='AVAILABLE' THEN
              INSERT INTO sponsorship.notifications(placement,kind) VALUES(result,'offer');
            END IF;
            RETURN result::text;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.leave_queue(item uuid) RETURNS boolean
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorship_slots FOR UPDATE;
            UPDATE sponsorship.sponsorship_placements SET status='CANCELLED' WHERE id=item
              AND status='WAITING' AND campaign IN (SELECT id FROM sponsorship.owner_campaigns);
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
        GRANT SELECT ON sponsorship.my_bookings TO screely_workflow
    """)
    op.execute("""
        GRANT EXECUTE ON FUNCTION sponsorship.availability,sponsorship.reserve,sponsorship.leave_queue
            TO screely_workflow
    """)


def downgrade() -> None:
    op.execute(
        """DROP FUNCTION sponsorship.leave_queue,sponsorship.reserve,sponsorship.availability,sponsorship.promote,sponsorship.capacity_check"""
    )
    op.execute("""DROP VIEW sponsorship.my_bookings,sponsorship.occupied,sponsorship.eligible""")
    op.execute(
        """DROP TABLE sponsorship.notifications,sponsorship.sponsorship_placements,sponsorship.sponsorship_slots"""
    )
