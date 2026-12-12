"""Add profiles and trusted role assignments."""

from alembic import op

revision = "20261212_01"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE ROLE screely_profile_reader NOLOGIN NOINHERIT")
    op.execute("GRANT screely_profile_reader TO postgres")
    op.execute("""
        CREATE TABLE public.profiles (
            id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
            display_name varchar(80)
        )
    """)
    op.execute("""
        CREATE TABLE public.user_roles (
            user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
            role text NOT NULL CHECK (
                role IN ('developer', 'sponsor', 'moderator', 'administrator',
                         'super_administrator')
            ),
            PRIMARY KEY (user_id, role)
        )
    """)
    op.execute("ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY")
    op.execute("ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY")
    op.execute("REVOKE ALL ON public.profiles, public.user_roles FROM PUBLIC, anon, authenticated")
    op.execute("GRANT SELECT ON public.profiles TO authenticated, screely_profile_reader")
    op.execute("GRANT USAGE ON SCHEMA public TO screely_profile_reader")
    op.execute("""
        CREATE POLICY read_own_profile ON public.profiles FOR SELECT TO authenticated
        USING (id = (SELECT auth.uid()))
    """)
    op.execute("""
        CREATE POLICY read_verified_profile ON public.profiles FOR SELECT TO screely_profile_reader
        USING (id = NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid)
    """)
    op.execute("""
        CREATE FUNCTION public.create_screely_profile()
        RETURNS trigger
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = ''
        AS $$
        BEGIN
            INSERT INTO public.profiles (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;
            RETURN NEW;
        END;
        $$
    """)
    op.execute("REVOKE ALL ON FUNCTION public.create_screely_profile() FROM PUBLIC")
    op.execute("""
        CREATE TRIGGER create_screely_profile
        AFTER INSERT ON auth.users
        FOR EACH ROW EXECUTE FUNCTION public.create_screely_profile()
    """)
    op.execute("INSERT INTO public.profiles (id) SELECT id FROM auth.users ON CONFLICT DO NOTHING")


def downgrade() -> None:
    op.execute("DROP TRIGGER create_screely_profile ON auth.users")
    op.execute("DROP FUNCTION public.create_screely_profile()")
    op.execute("DROP TABLE public.user_roles")
    op.execute("DROP TABLE public.profiles")
    op.execute("REVOKE USAGE ON SCHEMA public FROM screely_profile_reader")
    op.execute("DROP ROLE screely_profile_reader")
