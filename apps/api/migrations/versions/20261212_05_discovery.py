"""Publication, discovery, media and personal libraries."""

from alembic import op

revision = "20261212_05"
down_revision = "20261212_04"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        CREATE SCHEMA discovery
    """)
    op.execute("""
        REVOKE ALL ON SCHEMA discovery FROM PUBLIC, anon, authenticated
    """)
    op.execute("""
        GRANT USAGE ON SCHEMA discovery TO screely_workflow, screely_catalog_reader
    """)
    op.execute("""
        ALTER TABLE public.apps ADD COLUMN published_at timestamptz
    """)
    op.execute("""
        CREATE TABLE discovery.terms (
         kind text CHECK (kind IN ('category','tag','platform')),
         slug varchar(80) CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
         name varchar(80) NOT NULL CHECK (btrim(name)<>''),
         PRIMARY KEY(kind,slug)
        )
    """)
    op.execute("""
        INSERT INTO discovery.terms VALUES
         ('category','productivity','Productivity'),('category','design','Design'),
         ('category','finance','Finance'),('category','education','Education'),
         ('category','lifestyle','Lifestyle'),('category','entertainment','Entertainment'),
         ('tag','collaboration','Collaboration'),('tag','offline','Offline'),
         ('tag','open-source','Open source'),
         ('platform','web','Web'),('platform','ios','iOS'),('platform','android','Android'),
         ('platform','windows','Windows'),('platform','macos','macOS'),('platform','linux','Linux')
    """)
    op.execute("""
        CREATE TABLE discovery.classification (
         attempt uuid REFERENCES public.app_submissions ON DELETE CASCADE,
         kind text, slug varchar(80), PRIMARY KEY(attempt,kind,slug),
         FOREIGN KEY(kind,slug) REFERENCES discovery.terms
        )
    """)
    op.execute("""
        CREATE TABLE discovery.user_favorites (
         owner_id uuid DEFAULT workflow.actor() REFERENCES public.profiles ON DELETE CASCADE,
         app varchar(80) REFERENCES public.apps(slug) ON DELETE CASCADE,
         saved_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,app)
        )
    """)
    op.execute("""
        CREATE TABLE discovery.collections (
         id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
         owner_id uuid NOT NULL DEFAULT workflow.actor()
         REFERENCES public.profiles ON DELETE CASCADE,
         name varchar(100) NOT NULL CHECK (btrim(name)<>''),
         description varchar(500) NOT NULL DEFAULT '',
         shared boolean NOT NULL DEFAULT false, curated boolean NOT NULL DEFAULT false
        )
    """)
    op.execute("""
        CREATE TABLE discovery.collection_apps (
         collection uuid REFERENCES discovery.collections ON DELETE CASCADE,
         app varchar(80) REFERENCES public.apps(slug) ON DELETE CASCADE,
         position integer NOT NULL CHECK (position BETWEEN 1 AND 9999),
         PRIMARY KEY(collection,app)
        )
    """)
    op.execute("""
        CREATE TABLE discovery.screenshots (
         id uuid PRIMARY KEY,
         app varchar(80) NOT NULL REFERENCES public.apps(slug) ON DELETE CASCADE,
         storage_key text UNIQUE NOT NULL,
         alt varchar(180) NOT NULL CHECK (btrim(alt)<>''),
         description varchar(500) NOT NULL, source varchar(200) NOT NULL,
         platform varchar(80) NOT NULL, device varchar(80) NOT NULL,
         width integer NOT NULL, height integer NOT NULL, position integer NOT NULL,
         is_primary boolean NOT NULL DEFAULT false, visible boolean NOT NULL DEFAULT true,
         status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED'))
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX primary_screenshot ON discovery.screenshots(app) WHERE is_primary
    """)
    op.execute("""
        CREATE INDEX screenshot_order ON discovery.screenshots(app,position)
    """)
    op.execute("""
        CREATE INDEX favorites_app ON discovery.user_favorites(app)
    """)
    op.execute("""
        CREATE INDEX submission_by_app ON public.app_submissions(app_id,submitted_at DESC)
    """)
    op.execute("""
        CREATE VIEW discovery.owned WITH (security_barrier=true) AS
         SELECT a.slug FROM public.apps a JOIN workflow.mine d ON a.developer_slug=d.slug
    """)
    op.execute("""
        CREATE VIEW discovery.reviewable WITH (security_barrier=true) AS
         SELECT a.slug,a.name,a.summary,a.description,a.status FROM public.apps a
         JOIN public.developer_profiles d ON d.slug=a.developer_slug
         WHERE d.owner_id<>workflow.actor() AND 'moderator' IN (SELECT role FROM workflow.roles)
    """)
    op.execute("""
        CREATE VIEW discovery.gallery WITH (security_barrier=true) AS
         SELECT s.id,s.app,s.alt,s.description,s.source,s.platform,s.device,s.width,s.height,
         s.is_primary,s.position FROM discovery.screenshots s JOIN public.apps a ON a.slug=s.app
         WHERE a.status='PUBLISHED' AND s.visible AND s.status='APPROVED'
    """)
    op.execute("""
        CREATE VIEW discovery.catalog WITH (security_barrier=true) AS
         SELECT a.slug,a.name,a.summary,a.description,a.developer_slug,a.published_at,
         coalesce(t.categories,'{}') AS categories,coalesce(t.tags,'{}') AS tags,
         coalesce(t.platforms,'{}') AS platforms,
         (SELECT g.id FROM discovery.gallery g WHERE g.app=a.slug
         ORDER BY g.is_primary DESC,g.position,g.id LIMIT 1) AS cover,
         (SELECT count(*) FROM discovery.user_favorites f WHERE f.app=a.slug) AS popularity
         FROM public.apps a LEFT JOIN LATERAL (
         SELECT array_agg(c.slug ORDER BY c.slug) FILTER(WHERE c.kind='category') AS categories,
         array_agg(c.slug ORDER BY c.slug) FILTER(WHERE c.kind='tag') AS tags,
         array_agg(c.slug ORDER BY c.slug) FILTER(WHERE c.kind='platform') AS platforms
         FROM public.app_submissions s JOIN discovery.classification c ON c.attempt=s.id
         WHERE s.app_id=a.id AND s.decision='APPROVED') t ON true
         WHERE a.status='PUBLISHED'
    """)
    op.execute("""
        CREATE VIEW discovery.shared WITH (security_barrier=true) AS
         SELECT id,name,description,curated FROM discovery.collections WHERE shared
    """)
    op.execute("""
        CREATE VIEW discovery.shared_items WITH (security_barrier=true) AS
         SELECT m.collection,m.app,m.position FROM discovery.collection_apps m
         JOIN discovery.shared c ON c.id=m.collection JOIN public.apps a ON a.slug=m.app
         WHERE a.status='PUBLISHED'
    """)
    op.execute("""
        GRANT SELECT ON discovery.shared,discovery.shared_items,discovery.catalog,
         discovery.gallery,discovery.terms TO screely_catalog_reader,screely_workflow
    """)
    op.execute("""
        GRANT SELECT ON discovery.owned,discovery.reviewable TO screely_workflow
    """)
    op.execute("""
        ALTER TABLE discovery.terms ENABLE ROW LEVEL SECURITY
    """)
    op.execute("""
        CREATE POLICY browse ON discovery.terms FOR SELECT USING (true)
    """)
    op.execute("""
        CREATE POLICY manage ON discovery.terms FOR ALL TO screely_workflow
         USING ('moderator' IN (SELECT role FROM workflow.roles))
    """)
    op.execute("""
        GRANT INSERT,UPDATE(name) ON discovery.terms TO screely_workflow
    """)
    op.execute("""
        ALTER TABLE discovery.classification ENABLE ROW LEVEL SECURITY
    """)
    op.execute("""
        GRANT SELECT,INSERT ON discovery.classification TO screely_workflow
    """)
    op.execute("""
        CREATE POLICY inspect ON discovery.classification FOR SELECT TO screely_workflow
         USING (attempt IN (SELECT id FROM workflow.attempts))
    """)
    op.execute("""
        CREATE POLICY classify ON discovery.classification FOR INSERT TO screely_workflow
         WITH CHECK (attempt IN (SELECT id FROM workflow.attempts
          WHERE own AND status='PENDING_REVIEW'))
    """)
    op.execute("""
        ALTER TABLE discovery.collections ENABLE ROW LEVEL SECURITY
    """)
    op.execute("""
        CREATE POLICY personal ON discovery.collections TO screely_workflow
         USING (owner_id=workflow.actor()) WITH CHECK (owner_id=workflow.actor()
         AND (NOT curated OR 'moderator' IN (SELECT role FROM workflow.roles)))
    """)
    op.execute("""
        GRANT SELECT,INSERT,UPDATE,DELETE ON discovery.collections TO screely_workflow
    """)
    op.execute("""
        ALTER TABLE discovery.collection_apps ENABLE ROW LEVEL SECURITY
    """)
    op.execute("""
        CREATE POLICY membership ON discovery.collection_apps TO screely_workflow
         USING (collection IN (SELECT id FROM discovery.collections))
         WITH CHECK (collection IN (SELECT id FROM discovery.collections)
         AND app IN (SELECT slug FROM discovery.catalog))
    """)
    op.execute("""
        GRANT SELECT,INSERT,UPDATE,DELETE ON discovery.collection_apps TO screely_workflow
    """)
    op.execute("""
        ALTER TABLE discovery.user_favorites ENABLE ROW LEVEL SECURITY
    """)
    op.execute("""
        CREATE POLICY favorites ON discovery.user_favorites TO screely_workflow
         USING (owner_id=workflow.actor()) WITH CHECK (owner_id=workflow.actor()
         AND app IN (SELECT slug FROM discovery.catalog))
    """)
    op.execute("""
        GRANT SELECT,INSERT,DELETE ON discovery.user_favorites TO screely_workflow
    """)
    op.execute("""
        ALTER TABLE discovery.screenshots ENABLE ROW LEVEL SECURITY
    """)
    op.execute("""
        CREATE POLICY owner ON discovery.screenshots TO screely_workflow
         USING (app IN (SELECT slug FROM discovery.owned))
    """)
    op.execute("""
        CREATE POLICY moderate ON discovery.screenshots FOR SELECT TO screely_workflow
         USING (status='PENDING' AND app IN (SELECT slug FROM discovery.reviewable))
    """)
    op.execute("""
        GRANT SELECT,INSERT(id,app,storage_key,alt,description,source,platform,
         device,width,height,position),
         UPDATE(position,visible,is_primary),DELETE ON discovery.screenshots TO screely_workflow
    """)
    op.execute("""
        CREATE FUNCTION discovery.decide(image uuid,decision text) RETURNS boolean
         LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
         BEGIN
         IF decision NOT IN ('APPROVED','REJECTED') THEN RETURN false; END IF;
         UPDATE discovery.screenshots SET status=decision WHERE id=image AND status='PENDING'
         AND app IN (SELECT slug FROM discovery.reviewable);
         RETURN FOUND;
         END $$
    """)
    op.execute("""
        CREATE FUNCTION discovery.publish(target text) RETURNS boolean
         LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
         BEGIN
         UPDATE public.apps SET status='PUBLISHED',published_at=now() WHERE slug=target
         AND status='APPROVED' AND slug IN (SELECT slug FROM discovery.reviewable);
         RETURN FOUND;
         END $$
    """)
    op.execute("""
        REVOKE ALL ON ALL FUNCTIONS IN SCHEMA discovery FROM PUBLIC,anon,authenticated
    """)
    op.execute("""
        GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA discovery TO screely_workflow
    """)


def downgrade() -> None:
    op.execute("DROP SCHEMA discovery CASCADE")
    op.execute("DROP INDEX public.submission_by_app")
    op.execute("ALTER TABLE public.apps DROP COLUMN published_at")
