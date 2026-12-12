BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(13);
INSERT INTO auth.users(id) VALUES ('00000000-0000-0000-0000-000000000051'),
 ('00000000-0000-0000-0000-000000000052');
INSERT INTO public.apps(slug,name,summary,description,status)
VALUES ('disc-a','A','Test','App','PUBLISHED'), ('disc-b','B','Test','App','PUBLISHED');

SELECT ok(NOT has_schema_privilege('authenticated','discovery','USAGE'),'no direct access');
SELECT ok(NOT has_table_privilege('screely_catalog_reader','discovery.user_favorites','SELECT'),
 'favorites not publicly readable');
SELECT ok(NOT has_column_privilege('screely_workflow','discovery.screenshots','status','UPDATE'),
 'cannot approve uploads directly');
SET LOCAL ROLE screely_workflow;
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000051';
INSERT INTO discovery.user_favorites(app) VALUES ('disc-a'),('disc-a') ON CONFLICT DO NOTHING;
INSERT INTO discovery.collections(id,name) VALUES ('00000000-0000-0000-0000-000000000053','Private');
INSERT INTO discovery.collection_apps VALUES ('00000000-0000-0000-0000-000000000053','disc-b',2),
 ('00000000-0000-0000-0000-000000000053','disc-a',1);
SELECT set_config('test.saves',(SELECT count(*)::text FROM discovery.user_favorites),true);
SELECT set_config('test.hidden',(SELECT count(*)::text FROM discovery.shared
 WHERE id='00000000-0000-0000-0000-000000000053'),true);
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000052';
SELECT set_config('test.other',(SELECT count(*)::text FROM discovery.user_favorites),true);
SELECT set_config('test.collections',(SELECT count(*)::text FROM discovery.collections),true);
SELECT set_config('test.members',(SELECT count(*)::text FROM discovery.collection_apps),true);
DELETE FROM discovery.collections;
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000051';
UPDATE discovery.collections SET shared=true;
SET LOCAL ROLE screely_catalog_reader;
SELECT set_config('test.order',(SELECT string_agg(app,',' ORDER BY position)
 FROM discovery.shared_items WHERE collection='00000000-0000-0000-0000-000000000053'),true);
RESET ROLE;
SELECT is(current_setting('test.saves'),'1','deduplicates favorites');
SELECT is(current_setting('test.hidden'),'0','private by default');
SELECT is(current_setting('test.other'),'0','other favorites isolated');
SELECT is(current_setting('test.collections'),'0','other collections isolated');
SELECT is(current_setting('test.members'),'0','other memberships isolated');
SELECT is(current_setting('test.order'),'disc-a,disc-b','survives foreign delete and respects order');
UPDATE public.apps SET status='SUSPENDED' WHERE slug='disc-a';
SELECT is((SELECT count(*) FROM discovery.shared_items WHERE app='disc-a'),0::bigint,'hidden on suspension');
SELECT is((SELECT count(*) FROM discovery.catalog WHERE slug='disc-a'),0::bigint,'excluded from search');
SELECT ok(NOT discovery.publish('disc-a'),'ordinary user cannot publish');
SELECT ok(NOT has_column_privilege('screely_catalog_reader','discovery.collections','owner_id','SELECT'),
 'no owner disclosure');
SELECT * FROM finish();
ROLLBACK;
