"""Phase 3A campaigns."""

from alembic import op

revision = "20261213_07"
down_revision = "20261213_06"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE SCHEMA sponsorship
    """)
    op.execute("""
        REVOKE ALL ON SCHEMA sponsorship FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        GRANT USAGE ON SCHEMA sponsorship TO screely_workflow,screely_catalog_reader
    """)
    op.execute("""
        CREATE TABLE sponsorship.pricing_plans (
            plan text PRIMARY KEY, cents integer NOT NULL CHECK(cents>0),
            currency text NOT NULL DEFAULT 'USD', weight integer NOT NULL CHECK(weight>0))
    """)
    op.execute("""
        INSERT INTO sponsorship.pricing_plans(plan,cents,weight)
        VALUES ('Silver',1900,1),('Gold',4900,2),('Diamond',9900,4)
    """)
    op.execute("""
        CREATE TABLE sponsorship.sponsorships (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            app_id bigint NOT NULL REFERENCES public.apps,
            developer text NOT NULL REFERENCES public.developer_profiles,
            plan text NOT NULL REFERENCES sponsorship.pricing_plans,
            created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,app_id))
    """)
    op.execute("""
        CREATE INDEX sponsorship_app ON sponsorship.sponsorships(app_id)
    """)
    op.execute("""
        CREATE TABLE sponsorship.campaign_versions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            campaign uuid NOT NULL REFERENCES sponsorship.sponsorships ON DELETE CASCADE,
            headline text NOT NULL CHECK(length(btrim(headline)) BETWEEN 1 AND 100),
            image uuid REFERENCES discovery.screenshots ON DELETE SET NULL,
            original_image uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            status text NOT NULL DEFAULT 'PENDING'
                CHECK(status IN ('PENDING','APPROVED','REJECTED','OLD')))
    """)
    op.execute("""
        CREATE UNIQUE INDEX one_current_revision ON sponsorship.campaign_versions(campaign,status)
        WHERE status IN ('PENDING','APPROVED')
    """)
    op.execute("""
        CREATE TABLE sponsorship.campaign_reviews (
            version uuid PRIMARY KEY REFERENCES sponsorship.campaign_versions ON DELETE CASCADE,
            actor uuid NOT NULL, decision text NOT NULL, reason text NOT NULL,
            reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp())
    """)
    op.execute("""
        CREATE VIEW sponsorship.owner_campaigns WITH (security_barrier=true) AS
        SELECT s.*,a.slug,a.name FROM sponsorship.sponsorships s
        JOIN public.apps a ON a.id=s.app_id AND a.developer_slug=s.developer
        JOIN workflow.mine m ON m.slug=s.developer
    """)
    op.execute("""
        CREATE VIEW sponsorship.cards WITH (security_barrier=true) AS
        SELECT s.id,s.plan,a.name,a.slug,s.developer,v.id AS version,v.headline,
            g.id AS image,v.status,r.reason,d.owner_id=workflow.actor() AS own,v.created_at,
            EXISTS(SELECT FROM workflow.verified_apps va WHERE va.id=a.id) AS verified
        FROM sponsorship.sponsorships s JOIN public.apps a ON s.app_id=a.id
        JOIN public.developer_profiles d ON d.slug=s.developer
        JOIN sponsorship.campaign_versions v ON v.campaign=s.id
        LEFT JOIN sponsorship.campaign_reviews r ON r.version=v.id
        LEFT JOIN discovery.gallery g ON g.id=v.image AND g.app=a.slug
        WHERE a.developer_slug=s.developer AND
         ((d.owner_id=workflow.actor() AND 'developer' IN (SELECT role FROM workflow.roles))
          OR (d.owner_id<>workflow.actor() AND 'moderator' IN (SELECT role FROM workflow.roles)
            AND v.status='PENDING'))
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.submit_card(target text,tier text,cid uuid,
            title text,photo uuid) RETURNS uuid
        LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE a workflow.verified_apps; result uuid;
        BEGIN
            SELECT * INTO a FROM workflow.verified_apps WHERE slug=target
                AND developer_slug IN (SELECT slug FROM workflow.mine);
            IF NOT FOUND OR NOT EXISTS(SELECT FROM discovery.gallery WHERE app=target AND id=photo)
                OR NOT EXISTS(SELECT FROM sponsorship.pricing_plans WHERE plan=tier)
                THEN RETURN NULL; END IF;
            IF cid IS NULL THEN
                INSERT INTO sponsorship.sponsorships(app_id,developer,plan)
                  VALUES(a.id,a.developer_slug,tier) RETURNING id INTO result;
            ELSE
                SELECT id INTO result FROM sponsorship.sponsorships WHERE id=cid
                    AND app_id=a.id AND developer=a.developer_slug AND plan=tier FOR UPDATE;
                IF NOT FOUND OR EXISTS(SELECT FROM sponsorship.campaign_versions
                    WHERE campaign=cid AND status='PENDING') THEN RETURN NULL; END IF;
            END IF;
            INSERT INTO sponsorship.campaign_versions(campaign,headline,image,original_image)
                VALUES(result,title,photo,photo);
            RETURN result;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION sponsorship.review_card(cid uuid,vid uuid,result text,feedback text)
        RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
        DECLARE card sponsorship.cards;
        BEGIN
            PERFORM 1 FROM sponsorship.sponsorships WHERE id=cid FOR UPDATE;
            SELECT * INTO card FROM sponsorship.cards WHERE id=cid AND version=vid
                AND NOT own AND status='PENDING';
            IF NOT FOUND OR result IS NULL OR result NOT IN ('APPROVED','REJECTED')
              OR (result='REJECTED' AND nullif(btrim(feedback),'') IS NULL)
              THEN RETURN false; END IF;
            IF result='APPROVED' THEN
                IF card.image IS NULL OR NOT card.verified THEN RETURN false; END IF;
                UPDATE sponsorship.campaign_versions SET status='OLD'
                    WHERE campaign=cid AND status='APPROVED';
            END IF;
            UPDATE sponsorship.campaign_versions SET status=result WHERE id=vid;
            INSERT INTO sponsorship.campaign_reviews(version,actor,decision,reason)
                VALUES(vid,workflow.actor(),result,feedback);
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
        GRANT SELECT ON sponsorship.pricing_plans TO screely_catalog_reader,screely_workflow
    """)
    op.execute("""
        GRANT SELECT ON sponsorship.cards,sponsorship.owner_campaigns TO screely_workflow
    """)
    op.execute("""
        GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA sponsorship TO screely_workflow
    """)


def downgrade() -> None:
    op.execute("""DROP SCHEMA sponsorship CASCADE""")
