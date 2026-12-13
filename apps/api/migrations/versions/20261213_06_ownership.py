"""Private, app-bound verification and independent ownership review."""

from alembic import op

revision = "20261213_06"
down_revision = "20261212_05"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE TABLE workflow.store_listings (
            app_id bigint NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
            store text NOT NULL, external_id text NOT NULL, publisher text NOT NULL,
            site text, PRIMARY KEY (app_id, store), UNIQUE (store, external_id)
        )
    """)
    op.execute("""
        CREATE TABLE workflow.ownership_checks (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            app_id bigint NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
            developer text NOT NULL REFERENCES public.developer_profiles(slug),
            store text NOT NULL, external_id text NOT NULL, publisher text,
            site text, matched boolean NOT NULL, digest text,
            created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            expires_at timestamptz NOT NULL DEFAULT clock_timestamp() + interval '1 hour',
            method text CHECK (method IN ('website','publisher','account')),
            evidence text, status text NOT NULL DEFAULT 'OPEN'
                CHECK (status IN ('OPEN','PROVED','REVIEW','APPROVED','REJECTED'))
        )
    """)
    op.execute("""
        CREATE INDEX checks_owner ON workflow.ownership_checks(developer,app_id,status)
    """)
    op.execute("""
        CREATE TABLE workflow.app_claims (
            check_id uuid PRIMARY KEY REFERENCES workflow.ownership_checks(id) ON DELETE CASCADE,
            requested_at timestamptz NOT NULL DEFAULT clock_timestamp()
        )
    """)
    op.execute("""
        CREATE TABLE workflow.claim_reviews (
            check_id uuid PRIMARY KEY REFERENCES workflow.ownership_checks(id) ON DELETE CASCADE,
            reviewer uuid NOT NULL, decision text NOT NULL, reason text NOT NULL,
            reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp()
        )
    """)
    for table in ("store_listings", "ownership_checks", "app_claims", "claim_reviews"):
        op.execute(f"ALTER TABLE workflow.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON workflow.{table} FROM PUBLIC, anon, authenticated")
    op.execute("""
        CREATE VIEW workflow.verified_apps WITH (security_barrier=true) AS
        SELECT DISTINCT a.id,a.slug,a.developer_slug FROM public.apps a
        JOIN workflow.ownership_checks c ON c.app_id=a.id AND c.developer=a.developer_slug
        WHERE c.status='APPROVED' AND a.status='PUBLISHED'
    """)
    op.execute("""
        CREATE VIEW workflow.owner_apps WITH (security_barrier=true) AS
        SELECT a.slug,a.name,v.id IS NOT NULL AS verified
        FROM public.apps a JOIN workflow.mine m ON m.slug=a.developer_slug
        LEFT JOIN workflow.verified_apps v ON v.id=a.id WHERE a.status='PUBLISHED'
    """)
    op.execute("""
        CREATE VIEW workflow.checks WITH (security_barrier=true) AS
        SELECT c.id,a.slug,a.name,c.developer,d.name AS claimant,c.store,c.external_id,
            c.publisher,c.site,c.matched,c.method,c.evidence,c.status,c.created_at,
            c.expires_at,c.digest,r.reason,d.owner_id=workflow.actor() AS own,
            a.developer_slug IS NULL AS unowned,q.check_id IS NOT NULL AS claim
        FROM workflow.ownership_checks c JOIN public.apps a ON a.id=c.app_id
        JOIN public.developer_profiles d ON d.slug=c.developer
        LEFT JOIN workflow.claim_reviews r ON r.check_id=c.id
        LEFT JOIN workflow.app_claims q ON q.check_id=c.id
        WHERE (d.owner_id=workflow.actor() AND 'developer' IN (SELECT role FROM workflow.roles))
        OR (d.owner_id<>workflow.actor() AND 'moderator' IN (SELECT role FROM workflow.roles)
            AND c.status='REVIEW' AND a.status='PUBLISHED'
            AND (a.developer_slug IS NULL OR a.developer_slug=c.developer))
    """)
    op.execute("""
        CREATE FUNCTION workflow.start_check(target text,market text,listing text,title text,
            seller text,origin text,proof text) RETURNS uuid
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE a public.apps; dev text; result uuid; trusted boolean;
        BEGIN
            SELECT slug INTO dev FROM workflow.mine;
            IF dev IS NULL THEN RETURN NULL; END IF;
            SELECT * INTO a FROM public.apps WHERE slug=target AND status='PUBLISHED'
              AND (developer_slug IS NULL OR developer_slug=dev) FOR UPDATE;
            IF NOT FOUND THEN RETURN NULL; END IF;
            IF (SELECT count(*) FROM workflow.ownership_checks WHERE developer=dev
                AND created_at > now()-interval '1 hour') >= 20 THEN RETURN NULL; END IF;
            trusted := EXISTS(SELECT FROM workflow.store_listings s WHERE s.app_id=a.id
                AND s.store=market AND s.external_id=listing AND s.publisher=seller
                AND s.site=origin AND lower(a.name)=lower(title));
            INSERT INTO workflow.ownership_checks(app_id,developer,store,external_id,publisher,
                site,matched,digest)
            VALUES(a.id,dev,market,listing,seller,
                CASE WHEN lower(a.name)=lower(title) THEN origin END,trusted,
                CASE WHEN lower(a.name)=lower(title) AND origin IS NOT NULL THEN proof END)
            RETURNING id INTO result;
            RETURN result;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION workflow.submit_proof(cid uuid,kind text,details text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE c workflow.ownership_checks; linked boolean;
        BEGIN
            SELECT * INTO c FROM workflow.ownership_checks WHERE id=cid
                AND developer IN (SELECT slug FROM workflow.mine) AND status='OPEN' FOR UPDATE;
            IF NOT FOUND OR kind IS NULL OR kind NOT IN ('website','publisher','account')
                THEN RETURN false; END IF;
            SELECT developer_slug IS NOT NULL INTO linked FROM public.apps
              WHERE id=c.app_id AND status='PUBLISHED'
              AND (developer_slug IS NULL OR developer_slug=c.developer);
            IF NOT FOUND THEN RETURN false; END IF;
            IF kind='website' THEN
                IF c.digest IS NULL OR c.digest IS DISTINCT FROM details
                  OR c.expires_at<=clock_timestamp() THEN RETURN false; END IF;
            ELSIF nullif(btrim(details),'') IS NULL THEN RETURN false; END IF;
            UPDATE workflow.ownership_checks SET digest=NULL,method=kind,
                evidence=CASE WHEN kind<>'website' THEN details END,
                status=CASE WHEN NOT linked THEN 'PROVED'
                  WHEN kind='website' AND c.matched THEN 'APPROVED' ELSE 'REVIEW' END
                WHERE id=cid;
            RETURN true;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION workflow.claim_app(target text,cid uuid)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        BEGIN
            UPDATE workflow.ownership_checks SET status='REVIEW'
            WHERE id=cid AND developer IN (SELECT slug FROM workflow.mine)
              AND status='PROVED' AND app_id IN (SELECT id FROM public.apps
                WHERE slug=target AND developer_slug IS NULL AND status='PUBLISHED');
            IF NOT FOUND THEN RETURN false; END IF;
            INSERT INTO workflow.app_claims(check_id) VALUES(cid);
            RETURN true;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION workflow.review_claim(cid uuid,is_claim boolean,result text,feedback text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE c workflow.ownership_checks; a public.apps;
        BEGIN
            IF NOT EXISTS(SELECT FROM workflow.roles WHERE role='moderator')
              OR result IS NULL OR result NOT IN ('APPROVED','REJECTED')
              OR nullif(btrim(feedback),'') IS NULL THEN RETURN false; END IF;
            SELECT * INTO c FROM workflow.ownership_checks WHERE id=cid
              AND status='REVIEW' AND developer IN (SELECT slug FROM public.developer_profiles
                WHERE owner_id<>workflow.actor()) FOR UPDATE;
            IF NOT FOUND OR is_claim IS DISTINCT FROM
              EXISTS(SELECT FROM workflow.app_claims WHERE check_id=cid) THEN RETURN false; END IF;
            SELECT * INTO a FROM public.apps WHERE id=c.app_id AND status='PUBLISHED' FOR UPDATE;
            IF NOT FOUND OR (is_claim AND a.developer_slug IS NOT NULL)
              OR (NOT is_claim AND a.developer_slug IS DISTINCT FROM c.developer)
              THEN RETURN false; END IF;
            IF result='APPROVED' THEN
                IF c.publisher IS NOT NULL AND c.store='apple' THEN
                    INSERT INTO workflow.store_listings(app_id,store,external_id,publisher,site)
                    VALUES(a.id,c.store,c.external_id,c.publisher,c.site) ON CONFLICT DO NOTHING;
                    IF NOT EXISTS (SELECT FROM workflow.store_listings WHERE app_id=a.id
                        AND store=c.store AND external_id=c.external_id
                        AND publisher=c.publisher) THEN RETURN false; END IF;
                END IF;
                IF is_claim THEN
                    UPDATE public.apps SET developer_slug=c.developer WHERE id=a.id;
                END IF;
            END IF;
            INSERT INTO workflow.claim_reviews(check_id,reviewer,decision,reason)
                VALUES(cid,workflow.actor(),result,feedback);
            UPDATE workflow.ownership_checks SET status=result WHERE id=cid;
            RETURN true;
        END $$
    """)
    op.execute("GRANT SELECT ON workflow.checks,workflow.owner_apps TO screely_workflow")
    for fn in (
        "start_check(text,text,text,text,text,text,text)",
        "submit_proof(uuid,text,text)",
        "claim_app(text,uuid)",
        "review_claim(uuid,boolean,text,text)",
    ):
        op.execute(f"REVOKE ALL ON FUNCTION workflow.{fn} FROM PUBLIC,anon,authenticated")
        op.execute(f"GRANT EXECUTE ON FUNCTION workflow.{fn} TO screely_workflow")


def downgrade() -> None:
    op.execute("DROP FUNCTION workflow.review_claim(uuid,boolean,text,text)")
    op.execute("DROP FUNCTION workflow.claim_app(text,uuid)")
    op.execute("DROP FUNCTION workflow.submit_proof(uuid,text,text)")
    op.execute("DROP FUNCTION workflow.start_check(text,text,text,text,text,text,text)")
    op.execute("DROP VIEW workflow.owner_apps,workflow.checks")
    op.execute("DROP VIEW workflow.verified_apps")
    op.execute("DROP TABLE workflow.claim_reviews,workflow.app_claims")
    op.execute("DROP TABLE workflow.ownership_checks,workflow.store_listings")
