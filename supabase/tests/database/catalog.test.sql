BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(6);

INSERT INTO public.apps (slug, name, summary, description, status)
VALUES
    ('phase2-rls-public', 'Public', 'Public summary', 'Public details', 'PUBLISHED'),
    ('phase2-rls-draft', 'Draft', 'Draft summary', 'Draft details', 'DRAFT'),
    ('phase2-rls-approved', 'Approved', 'Approved summary', 'Approved details', 'APPROVED'),
    ('phase2-rls-suspended', 'Suspended', 'Suspended summary', 'Suspended details', 'SUSPENDED');

SELECT ok(NOT has_column_privilege('anon', 'public.apps', 'slug', 'SELECT'),
          'anon has no direct catalog access');
SELECT ok(NOT has_column_privilege('authenticated', 'public.apps', 'slug', 'SELECT'),
          'authenticated has no direct catalog access');
SELECT ok(NOT has_table_privilege('screely_catalog_reader', 'public.apps', 'INSERT'),
          'catalog reader cannot create apps');
SELECT ok(NOT has_column_privilege('screely_catalog_reader', 'public.apps', 'status', 'UPDATE'),
          'catalog reader cannot publish apps');
SELECT ok(NOT has_column_privilege('screely_catalog_reader', 'public.apps', 'id', 'SELECT'),
          'catalog reader cannot access internal IDs');

SET LOCAL ROLE screely_catalog_reader;
SELECT set_config('screely.qa_catalog_slugs', coalesce(string_agg(slug, ',' ORDER BY slug), ''), true)
FROM public.apps
WHERE slug LIKE 'phase2-rls-%';
RESET ROLE;

SELECT is(
    current_setting('screely.qa_catalog_slugs'),
    'phase2-rls-public',
    'RLS exposes published apps with no status filter in the query'
);

SELECT * FROM finish();
ROLLBACK;
