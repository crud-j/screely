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

SELECT is((SELECT count(*) FROM sponsorship.active_cards),0::bigint,'no future display');
UPDATE sponsorship.sponsorship_placements SET starts=now(),ends=now()+interval '1 month' WHERE id=:'pid';
SELECT is((SELECT count(*) FROM sponsorship.active_cards),1::bigint,'activation at start');

SELECT id AS notice FROM sponsorship.inbox WHERE placement=:'pid' AND kind='paid' \gset
SELECT ok(sponsorship.mark_read(:'notice'),'owner mark read');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT ok(NOT sponsorship.mark_read(:'notice'),'other owner denied');
RESET "request.jwt.claim.sub";
SELECT ok(:'notice' IN (SELECT sponsorship.tick('ci')),'tick queues payment');
SELECT is((SELECT count(*) FROM sponsorship.tick('ci')),0::bigint,'no duplicate jobs');
SELECT is((SELECT kind FROM sponsorship.take_notice(:'notice')),'paid','claim once');
SELECT is((SELECT count(*) FROM sponsorship.take_notice(:'notice')),0::bigint,'duplicate job ignored');
SELECT sponsorship.delivered(:'notice','test-id');
SELECT ok(sponsorship.delivery_event('test-event','test-id','email.bounced'),'bounce');
SELECT ok(sponsorship.delivery_event('test-event','test-id','email.bounced'),'idempotent callback');
SELECT is((SELECT count(*) FROM sponsorship.delivery_events WHERE event_id='test-event'),1::bigint,'one event');
SELECT is((SELECT count(*) FROM sponsorship.active_cards),1::bigint,'bounce does not change payment');
UPDATE sponsorship.sponsorship_placements SET ends=now()+interval '7 days' WHERE id=:'pid';
SELECT is((SELECT count(*) FROM sponsorship.tick('ci')),1::bigint,'priority reminder');
SELECT id AS renewal FROM sponsorship.notifications WHERE placement=:'pid' AND kind='renewal' \gset
SELECT is((SELECT deadline FROM sponsorship.take_notice(:'renewal')),now()+interval '6 days','priority deadline');
UPDATE sponsorship.notifications SET first_attempt=now()-interval '25 hours',due=now() WHERE id=:'renewal';
SELECT is((SELECT count(*) FROM sponsorship.tick('ci')),0::bigint,'no replay after provider idempotency window');
SELECT is((SELECT state FROM sponsorship.notifications WHERE id=:'renewal'),'REVIEW','uncertain send for review');
SELECT * FROM finish();
ROLLBACK;
