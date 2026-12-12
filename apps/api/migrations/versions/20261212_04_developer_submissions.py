"""Owner submissions and independent moderation."""

from alembic import op

revision = "20261212_04"
down_revision = "20261212_03"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE ROLE screely_workflow NOLOGIN NOINHERIT")
    op.execute("GRANT screely_workflow TO postgres")
    op.execute("CREATE SCHEMA workflow")
    op.execute("REVOKE ALL ON SCHEMA workflow FROM PUBLIC, anon, authenticated")
    op.execute("GRANT USAGE ON SCHEMA workflow TO screely_workflow")
    op.execute("""
        CREATE TABLE public.developer_profiles (
            slug varchar(80) PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
            owner_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id),
            name varchar(100) NOT NULL CHECK (btrim(name) <> ''),
            bio varchar(600) NOT NULL CHECK (btrim(bio) <> '')
        )
    """)
    op.execute("""
        ALTER TABLE public.apps ADD COLUMN developer_slug varchar(80)
            REFERENCES public.developer_profiles(slug)
    """)
    op.execute("CREATE INDEX apps_developer ON public.apps(developer_slug, status)")
    op.execute("""
        CREATE TABLE public.app_submissions (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            app_id bigint NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
            submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            name varchar(120) NOT NULL,
            summary varchar(280) NOT NULL,
            description text NOT NULL,
            decision text CHECK (decision IN ('APPROVED','REJECTED')),
            reason varchar(600),
            CHECK (decision IS DISTINCT FROM 'REJECTED' OR coalesce(btrim(reason),'') <> '')
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX one_pending_attempt ON public.app_submissions(app_id)
        WHERE decision IS NULL
    """)
    op.execute("""
        CREATE TABLE public.app_status_history (
            submission_id uuid REFERENCES public.app_submissions(id) ON DELETE CASCADE,
            actor uuid NOT NULL,
            status text CHECK (status IN ('PENDING_REVIEW','APPROVED','REJECTED')),
            recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
            PRIMARY KEY (submission_id, status)
        )
    """)
    for table in ("developer_profiles", "app_submissions", "app_status_history"):
        op.execute(f"ALTER TABLE public.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON public.{table} FROM PUBLIC, anon, authenticated")
    op.execute("GRANT SELECT (developer_slug) ON public.apps TO screely_catalog_reader")
    op.execute("""
        GRANT SELECT (slug,name,bio) ON public.developer_profiles TO screely_catalog_reader
    """)
    op.execute("""
        CREATE POLICY published_developers ON public.developer_profiles
        FOR SELECT TO screely_catalog_reader USING (
            EXISTS (SELECT FROM public.apps a WHERE a.developer_slug = developer_profiles.slug
                    AND a.status = 'PUBLISHED')
        )
    """)
    # Only the Worker can enter this schema. Definer functions have a fixed search path,
    # no dynamic SQL and no direct grants on the underlying tables for the caller.
    op.execute("""
        CREATE FUNCTION workflow.actor() RETURNS uuid LANGUAGE sql STABLE AS $$
            SELECT nullif(current_setting('request.jwt.claim.sub', true),'')::uuid
        $$
    """)
    op.execute("""
        CREATE VIEW workflow.roles WITH (security_barrier=true) AS
        SELECT role FROM public.user_roles WHERE user_id = workflow.actor()
    """)
    op.execute("""
        CREATE VIEW workflow.mine WITH (security_barrier=true) AS
        SELECT slug,name,bio FROM public.developer_profiles
        WHERE owner_id = workflow.actor() AND 'developer' IN (SELECT role FROM workflow.roles)
    """)
    op.execute("""
        CREATE VIEW workflow.attempts WITH (security_barrier=true) AS
        SELECT s.id,a.slug,d.name AS developer,s.name,s.summary,s.description,
               coalesce(s.decision,'PENDING_REVIEW') AS status,s.reason,s.submitted_at,
               d.owner_id = workflow.actor() AS own
        FROM public.app_submissions s JOIN public.apps a ON a.id = s.app_id
        JOIN public.developer_profiles d ON d.slug = a.developer_slug
        WHERE (d.owner_id = workflow.actor() AND 'developer' IN (SELECT role FROM workflow.roles))
           OR (d.owner_id <> workflow.actor() AND 'moderator' IN (SELECT role FROM workflow.roles)
               AND s.decision IS NULL AND a.status = 'PENDING_REVIEW')
    """)
    op.execute("""
        CREATE FUNCTION workflow.save_profile(p_slug text, p_name text, p_bio text)
        RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
        BEGIN
            IF NOT EXISTS (SELECT FROM workflow.roles WHERE role='developer') THEN
                RETURN 403;
            END IF;
            INSERT INTO public.developer_profiles(slug,owner_id,name,bio)
            VALUES (p_slug,workflow.actor(),p_name,p_bio)
            ON CONFLICT (owner_id) DO UPDATE SET name=p_name,bio=p_bio
                WHERE developer_profiles.slug=p_slug;
            IF NOT FOUND THEN RETURN 409; END IF;
            RETURN 200;
        EXCEPTION WHEN unique_violation THEN RETURN 409;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION workflow.submit(p_slug text,p_name text,p_summary text,
                                        p_description text,previous uuid)
        RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
        DECLARE dev text; app bigint; attempt uuid;
        BEGIN
            SELECT slug INTO dev FROM workflow.mine;
            IF dev IS NULL THEN RETURN 403; END IF;
            IF previous IS NULL THEN
                INSERT INTO public.apps(slug,name,summary,description,developer_slug,status)
                VALUES (p_slug,p_name,p_summary,p_description,dev,'PENDING_REVIEW')
                ON CONFLICT (slug) DO NOTHING RETURNING id INTO app;
                IF NOT FOUND THEN RETURN 409; END IF;
            ELSE
                SELECT id INTO app FROM public.apps WHERE slug=p_slug AND developer_slug=dev
                    FOR UPDATE;
                IF NOT FOUND THEN RETURN 404; END IF;
                IF previous IS DISTINCT FROM (
                    SELECT id FROM public.app_submissions WHERE app_id=app
                    ORDER BY submitted_at DESC,id DESC LIMIT 1
                ) THEN RETURN 409; END IF;
                UPDATE public.apps SET name=p_name,summary=p_summary,description=p_description,
                    status='PENDING_REVIEW' WHERE id=app AND status='REJECTED';
                IF NOT FOUND THEN RETURN 409; END IF;
            END IF;
            INSERT INTO public.app_submissions(app_id,name,summary,description)
            VALUES (app,p_name,p_summary,p_description) RETURNING id INTO attempt;
            INSERT INTO public.app_status_history(submission_id,actor,status)
            VALUES (attempt,workflow.actor(),'PENDING_REVIEW');
            RETURN 201;
        END $$
    """)
    op.execute("""
        CREATE FUNCTION workflow.review(attempt uuid,result text,feedback text)
        RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
        DECLARE app bigint;
        BEGIN
            IF NOT EXISTS (SELECT FROM workflow.roles WHERE role='moderator') THEN
                RETURN 403;
            END IF;
            IF result IS NULL OR result NOT IN ('APPROVED','REJECTED')
                OR (result='REJECTED' AND coalesce(btrim(feedback),'')='') THEN
                RETURN 422;
            END IF;
            SELECT a.id INTO app FROM public.apps a
                JOIN public.developer_profiles d ON d.slug=a.developer_slug
                JOIN public.app_submissions s ON s.app_id=a.id
                WHERE s.id=attempt AND d.owner_id <> workflow.actor() FOR UPDATE OF a;
            IF NOT FOUND THEN RETURN 404; END IF;
            UPDATE public.app_submissions SET decision=result,reason=feedback
                WHERE id=attempt AND decision IS NULL
                AND EXISTS (SELECT FROM public.apps WHERE id=app AND status='PENDING_REVIEW');
            IF NOT FOUND THEN RETURN 409; END IF;
            UPDATE public.apps SET status=result WHERE id=app;
            INSERT INTO public.app_status_history(submission_id,actor,status)
            VALUES (attempt,workflow.actor(),result);
            RETURN 200;
        END $$
    """)
    op.execute("REVOKE ALL ON ALL FUNCTIONS IN SCHEMA workflow FROM PUBLIC, anon, authenticated")
    op.execute("GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA workflow TO screely_workflow")
    op.execute("GRANT SELECT ON workflow.roles,workflow.mine,workflow.attempts TO screely_workflow")


def downgrade() -> None:
    op.execute("DROP SCHEMA workflow CASCADE")
    op.execute("DROP TABLE public.app_status_history, public.app_submissions")
    op.execute("DROP POLICY published_developers ON public.developer_profiles")
    op.execute("ALTER TABLE public.apps DROP COLUMN developer_slug")
    op.execute("DROP TABLE public.developer_profiles")
    op.execute("DROP ROLE screely_workflow")
