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

INSERT INTO public.user_roles VALUES('00000000-0000-0000-0000-000000000072','administrator');
SELECT gen_random_uuid() AS token, gen_random_uuid() AS event \gset
SELECT sponsorship.reserve(:'campaign',now()+interval '1 day',null,gen_random_uuid(),false)::uuid AS pid \gset
SAVEPOINT before_polar;
SELECT gen_random_uuid() AS product, gen_random_uuid() AS remote, gen_random_uuid() AS session \gset
SELECT is((SELECT count(*) FROM sponsorship.open_polar(:'pid',:'token','local-db',:'product',1900)),0::bigint,'reject wrong quote');
SET LOCAL ROLE screely_workflow;
SELECT tid FROM sponsorship.open_polar(:'pid',:'token','local-db',:'product',4900) \gset
SET LOCAL ROLE screely_jobs;
UPDATE sponsorship.polar_sessions SET checkout=:'session' WHERE attempt=:'tid';
RESET ROLE;
SELECT is((SELECT session_id FROM sponsorship.open_polar(:'pid',gen_random_uuid(),'local-db',:'product',4900)),:'session'::uuid,'resume same checkout');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT ok(NOT sponsorship.simulate(:'tid',gen_random_uuid(),'PAID','local-db'),'simulator cannot settle Polar');
SELECT ok(NOT sponsorship.resolve_polar(:'tid','staging',:'session',:'product',:'remote',4900,'wrong','PAID',now()),'environment isolated');
SELECT ok(NOT sponsorship.resolve_polar(:'tid','local-db',:'session',:'product',:'remote',9900,'wrong','PAID',now()),'mismatched price denied');
SAVEPOINT before_late;
SELECT ok(sponsorship.resolve_polar(:'tid','local-db',:'session',:'product',:'remote',4900,'late','PAID',now()+interval '2 days'),'late evidence stored');
SELECT ok(refund_reason IS NOT NULL,'late refund queued') FROM sponsorship.polar_work WHERE attempt=:'tid';
ROLLBACK TO before_late;
SELECT ok(sponsorship.resolve_polar(:'tid','local-db',:'session',:'product',:'remote',4900,'paid','PAID',now()),'paid');
SELECT ok(sponsorship.resolve_polar(:'tid','local-db',:'session',:'product',:'remote',4900,'paid','PAID',now()),'duplicate safe');
SELECT is(sponsorship.cancel_term(null,:'tid','test'),null::text,'no simulated refund');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000071';
SELECT ok(sponsorship.request_polar_refund(:'pid',null,null,'local-db'),'owner requests future refund');
SELECT ok(sponsorship.resolve_polar(:'tid','local-db',:'session',:'product',:'remote',4900,'refunded','REFUNDED',now()),'confirmed refund');
RESET ROLE;
SELECT is((SELECT count(*) FROM sponsorship.occupied WHERE id=:'pid'),0::bigint,'Polar releases capacity');
ROLLBACK TO before_polar;
SELECT sponsorship.checkout(:'pid',:'token','ci') AS attempt \gset
SELECT order_id AS ref FROM sponsorship.receipts WHERE id=:'pid' \gset
SELECT is(sponsorship.checkout(:'pid',:'token','ci'),:'attempt'::uuid,'idempotent attempt');
SELECT is(sponsorship.checkout(:'pid',gen_random_uuid(),'ci'),null::uuid,'second attempt blocked');
SELECT ok(NOT sponsorship.simulate(:'attempt',:'event','PAID','ci'),'owner cannot resolve');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT ok(sponsorship.simulate(:'attempt',:'event','DECLINED','ci'),'test decline');
SELECT ok(NOT sponsorship.settle('ci',:'event',:'attempt',:'ref',100,'USD','DECLINED'),'amount bound');
SELECT ok(NOT sponsorship.settle('staging',:'event',:'attempt',:'ref',4900,'USD','DECLINED'),'environment bound');
SELECT ok(sponsorship.settle('ci',:'event',:'attempt',:'ref',4900,'USD','DECLINED'),'apply decline');
SELECT ok(sponsorship.settle('ci',:'event',:'attempt',:'ref',4900,'USD','DECLINED'),'replay acknowledged');
SELECT is((SELECT count(*) FROM sponsorship.receipts),0::bigint,'admin cannot read owner subscription');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000071';
SELECT is(deadline,now()+interval '24 hours','decline preserves deadline') FROM sponsorship.receipts WHERE id=:'pid';
SELECT sponsorship.checkout(:'pid',gen_random_uuid(),'ci') AS retry \gset
UPDATE sponsorship.sponsorship_placements SET deadline=now()-interval '2 minutes' WHERE id=:'pid';
SELECT sponsorship.promote();
SELECT is(status,'PROCESSING','attempt protected after deadline') FROM sponsorship.receipts WHERE id=:'pid';
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT ok(sponsorship.simulate(:'retry',gen_random_uuid(),'PAID','ci'),'provider history');
SELECT is(sponsorship.admin_reconcile('ci'),1,'recover callback');
SELECT is(sponsorship.admin_reconcile('ci'),0,'reconcile once');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000071';
SELECT is(status,'PAID','confirmed') FROM sponsorship.receipts WHERE id=:'pid';

SAVEPOINT before_cancel;
SELECT is(sponsorship.cancel_term(:'pid',null,null),'REFUNDED','full future refund');
SELECT is((SELECT count(*) FROM sponsorship.occupied WHERE id=:'pid'),0::bigint,'capacity freed');
ROLLBACK TO before_cancel;
UPDATE sponsorship.sponsorship_placements SET starts=now()-interval '25 days',ends=now()+interval '5 days' WHERE id=:'pid';
SELECT ok(sponsorship.subscription_change(:'campaign','Diamond'),'change next term');
SELECT sponsorship.reserve(null,null,:'pid',gen_random_uuid(),false)::uuid AS child \gset
SELECT is(cents,9900,'next term new quote') FROM sponsorship.receipts WHERE id=:'child';
SELECT is(cents,4900,'existing price preserved') FROM sponsorship.receipts WHERE id=:'pid';
SELECT is(sponsorship.cancel_term(:'pid',null,null),'ENDS_AS_SCHEDULED','current period remains');
SELECT is(sponsorship.cancel_term(null,:'retry','invalid'),null::text,'no self-refund');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT is(sponsorship.cancel_term(null,:'retry','test refund'),'REFUNDED','admin refund');
SELECT is((SELECT count(*) FROM sponsorship.occupied WHERE id=:'child'),1::bigint,'next term unaffected');
SELECT is((SELECT count(*) FROM sponsorship.refunds WHERE payment=:'retry'),1::bigint,'one refund');
SELECT * FROM finish();
ROLLBACK;
