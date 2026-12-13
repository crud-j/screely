BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT no_plan();
INSERT INTO auth.users(id) VALUES ('00000000-0000-0000-0000-000000000071'),('00000000-0000-0000-0000-000000000072');
INSERT INTO public.user_roles VALUES ('00000000-0000-0000-0000-000000000071','developer'),
('00000000-0000-0000-0000-000000000071','moderator'),('00000000-0000-0000-0000-000000000072','moderator');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000071';
SELECT is(workflow.save_profile('sponsor-demo','Demo','QA'),200,'owner profile');
INSERT INTO public.apps(slug,name,summary,description,status,developer_slug)
VALUES ('sponsor-qa','Example','Test','QA','PUBLISHED','sponsor-demo') RETURNING id AS appid \gset
INSERT INTO discovery.screenshots(id,app,storage_key,alt,description,source,platform,device,width,height,position,status)
VALUES(gen_random_uuid(),'sponsor-qa','qa/mock','First','Screen','Owner','ios','Phone',360,640,1,'APPROVED') RETURNING id AS image \gset
SELECT is(sponsorship.submit_card('sponsor-qa','Gold',NULL,'Test',:'image'),NULL::uuid,'unverified developer blocked');
INSERT INTO workflow.ownership_checks(app_id,developer,store,external_id,matched,method,status)
VALUES(:'appid','sponsor-demo','manual','',false,'publisher','APPROVED');
SELECT sponsorship.submit_card('sponsor-qa','Gold',NULL,'First',:'image') AS campaign \gset
SELECT version AS vid FROM sponsorship.cards WHERE id=:'campaign' \gset
SELECT ok(NOT sponsorship.review_card(:'campaign',:'vid','APPROVED',''),'no self approval');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT ok(sponsorship.review_card(:'campaign',:'vid','APPROVED',''),'independent approval');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000071';
SELECT is(sponsorship.submit_card('sponsor-qa','Gold',:'campaign','Edited',:'image'),:'campaign'::uuid,'submit edit');
SELECT is((SELECT headline FROM sponsorship.cards WHERE status='APPROVED'),'First','prior approved version remains');
SELECT version AS draft FROM sponsorship.cards WHERE status='PENDING' \gset
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT ok(sponsorship.review_card(:'campaign',:'draft','REJECTED','Please revise'),'reject change');
SELECT ok(NOT sponsorship.review_card(:'campaign',:'draft','APPROVED',''),'stale decision');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000071';
SELECT is((SELECT headline FROM sponsorship.cards WHERE status='APPROVED'),'First','keep first');
DELETE FROM discovery.screenshots WHERE id=:'image';
SELECT ok((SELECT image IS NULL FROM sponsorship.cards WHERE status='APPROVED'),'media removal preserved history');
SELECT ok(NOT has_table_privilege('screely_workflow','sponsorship.sponsorships','UPDATE'),'no direct updates');
SELECT * FROM finish();
ROLLBACK;
