BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(19);

INSERT INTO auth.users(id) VALUES ('00000000-0000-0000-0000-000000000041'),
                                  ('00000000-0000-0000-0000-000000000042');
INSERT INTO public.user_roles VALUES
    ('00000000-0000-0000-0000-000000000041','developer'),
    ('00000000-0000-0000-0000-000000000041','moderator'),
    ('00000000-0000-0000-0000-000000000042','developer'),
    ('00000000-0000-0000-0000-000000000042','moderator');

SELECT ok(NOT has_schema_privilege('authenticated','workflow','USAGE'),'no client RPC');
SELECT ok(NOT has_table_privilege('screely_workflow','public.apps','UPDATE'),'no direct publishing');
SELECT ok(NOT has_column_privilege('screely_catalog_reader','public.developer_profiles',
                                    'owner_id','SELECT'),'no public account ID');
SELECT is(workflow.save_profile('qa-dev','A','Bio'),403,'no subject');
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000041';
SELECT is(workflow.submit('qa-item','App','Text','Body',NULL),403,'profile required');
SELECT is(workflow.save_profile('qa-dev','A','Bio'),200,'create profile');
SELECT is(workflow.save_profile('qa-renamed','A','Bio'),409,'stable slug');
SELECT is(workflow.submit('qa-item','App','Text','Body',NULL),201,'first attempt');
SELECT is(workflow.submit('qa-item','App','Text','Body',NULL),409,'duplicate');
SELECT set_config('qa.first',(SELECT id::text FROM workflow.attempts WHERE slug='qa-item'),true);
SELECT is(workflow.review(current_setting('qa.first')::uuid,'APPROVED',''),404,'no self-review');
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000042';
SELECT is(workflow.save_profile('qa-dev','B','Bio'),409,'no takeover');
SELECT is(workflow.save_profile('qa-other','B','Bio'),200,'second developer');
SELECT is(workflow.submit('qa-item','App','Text','Body',current_setting('qa.first')::uuid),
          404,'cannot revise another developer app');
SELECT is(workflow.review(current_setting('qa.first')::uuid,'PUBLISHED',''),422,'no publication');
SELECT is(workflow.review(current_setting('qa.first')::uuid,'REJECTED',' '),422,'reason required');
SELECT is(workflow.review(current_setting('qa.first')::uuid,'REJECTED','Fix'),200,'reject');
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000041';
SELECT is(workflow.submit('qa-item','App','Text','New',current_setting('qa.first')::uuid),
          201,'owner revision');
SET LOCAL "request.jwt.claim.sub" = '00000000-0000-0000-0000-000000000042';
SELECT is(workflow.review(current_setting('qa.first')::uuid,'APPROVED',''),409,'stale decision');
SELECT is((SELECT count(*) FROM public.app_status_history h
           JOIN public.app_submissions s ON h.submission_id=s.id
           JOIN public.apps a ON a.id=s.app_id WHERE a.slug='qa-item'),3::bigint,'history');
SELECT * FROM finish();
ROLLBACK;
