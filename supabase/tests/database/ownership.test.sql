BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT no_plan();
INSERT INTO auth.users(id) VALUES ('00000000-0000-0000-0000-000000000061'),('00000000-0000-0000-0000-000000000062');
INSERT INTO public.user_roles SELECT id, r FROM auth.users CROSS JOIN unnest(ARRAY['developer','moderator']) r
 WHERE id IN ('00000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000062');
INSERT INTO public.apps(slug,name,summary,description,status) VALUES
 ('own-test','Sample','Summary','Body','PUBLISHED'),('own-private','Draft','Summary','Body','DRAFT');
SELECT ok(NOT has_table_privilege('authenticated','workflow.ownership_checks','SELECT'),'no direct evidence access');
SELECT ok(NOT has_table_privilege('screely_workflow','workflow.claim_reviews','UPDATE'),'reviews immutable');
SELECT ok(has_table_privilege('screely_workflow','workflow.checks','SELECT'),'actor-filtered review access');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000061';
SELECT is(workflow.save_profile('own-one','One','Studio'),200,'first profile');
SELECT is(workflow.start_check('own-private','manual','',NULL,NULL,NULL,NULL),NULL::uuid,'draft unavailable');
SELECT set_config('test.one',workflow.start_check('own-test','apple','123','Sample','ACME','https://acme.com','proof')::text,true) AS first_check \gset
SELECT ok(NOT workflow.submit_proof(:'first_check','website','wrong'),'bad file');
SELECT ok(workflow.submit_proof(:'first_check','website','proof'),'website proof');
SELECT ok(NOT workflow.submit_proof(:'first_check','website','proof'),'cannot reuse proof');
SELECT ok(workflow.claim_app('own-test',:'first_check'),'claim');
SELECT ok(NOT workflow.review_claim(:'first_check',true,'APPROVED','self'),'self-review blocked');
SELECT is((SELECT count(*) FROM workflow.owner_apps),0::bigint,'website does not give control');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000062';
SELECT is(workflow.save_profile('own-two','Two','Studio'),200,'second profile');
SELECT workflow.start_check('own-test','manual','',NULL,NULL,NULL,NULL) AS second_check \gset
SELECT ok(workflow.submit_proof(:'second_check','account','Store control proof'),'manual proof');
SELECT ok(workflow.claim_app('own-test',:'second_check'),'competing claim');
SELECT ok(workflow.review_claim(:'first_check',true,'APPROVED','Verified identity'),'approve independently');
SELECT is(workflow.start_check('own-test','manual','',NULL,NULL,NULL,NULL),NULL::uuid,'no takeover');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000061';
SELECT ok(NOT workflow.review_claim(:'second_check',true,'APPROVED','stale'),'stale claim cannot replace owner');
SELECT ok((SELECT verified FROM workflow.owner_apps WHERE slug='own-test'),'verified owner');
SELECT ok(EXISTS(SELECT FROM discovery.owned WHERE slug='own-test'),'eligible for media management');
SELECT is((SELECT count(*) FROM workflow.attempts WHERE slug='own-test'),0::bigint,'no invented submission');
SELECT workflow.start_check('own-test','apple','123','Sample','ACME','https://acme.com','next') AS match_check \gset
SELECT ok((SELECT matched FROM workflow.checks WHERE id=:'match_check'),'confirmed app matches');
UPDATE workflow.ownership_checks SET expires_at=now()-interval '1 second' WHERE id=:'match_check';
SELECT ok(NOT workflow.submit_proof(:'match_check','website','next'),'expired proof');
SELECT * FROM finish();
ROLLBACK;
