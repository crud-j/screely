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

SELECT gen_random_uuid() AS token, '2096-01-31T10:00:00Z'::timestamptz AS first_at \gset
SELECT sponsorship.reserve(:'campaign',:'first_at',null,:'token',false)::uuid AS pid \gset
SELECT is(deadline,now()+interval '24 hours','full payment window') FROM sponsorship.my_bookings WHERE id=:'pid';
SELECT is(ends,'2096-02-29 10:00Z'::timestamptz,'leap month clamp') FROM sponsorship.my_bookings WHERE id=:'pid';
SELECT is(sponsorship.reserve(:'campaign',:'first_at',null,:'token',false),:'pid','retry returns original');
SELECT is(sponsorship.reserve(:'campaign',:'first_at',null,gen_random_uuid(),true),'APP_BOOKING_OVERLAP','no overlapping waitlist');
SELECT is(sponsorship.availability(:'campaign','2096-02-29 10:00Z'),'AVAILABLE','adjacent period');
UPDATE sponsorship.sponsorship_placements SET deadline=now(),status='PROCESSING' WHERE id=:'pid';
SELECT is(sponsorship.availability(:'campaign','2096-02-28 10:00Z'),'APP_BOOKING_OVERLAP','protected payment');
UPDATE sponsorship.sponsorship_placements SET status='HELD' WHERE id=:'pid';
SELECT is(sponsorship.availability(:'campaign','2096-02-28 10:00Z'),'AVAILABLE','expired hold');
INSERT INTO public.apps(slug,name,summary,description,status,developer_slug)
SELECT 'extra-'||n,'Another','Test','QA','PUBLISHED','sponsor-demo' FROM generate_series(1,9) AS n;
INSERT INTO sponsorship.sponsorships(app_id,developer,plan)
SELECT id,'sponsor-demo','Silver' FROM public.apps WHERE slug IN (SELECT 'extra-'||n FROM generate_series(1,9) AS n);
INSERT INTO sponsorship.sponsorship_placements(campaign,app_id,request_key,starts,ends,plan,cents,currency,weight,status,deadline)
SELECT id,app_id,gen_random_uuid(),'2096-02-05','2096-03-05','Silver',1900,'USD',1,'HELD',now()+interval '24 hours'
FROM sponsorship.sponsorships WHERE id<>:'campaign' AND developer='sponsor-demo';
SELECT is(sponsorship.availability(:'campaign',:'first_at'),'FULL','peak occupancy after start');
SELECT sponsorship.reserve(:'campaign',:'first_at',null,gen_random_uuid(),true)::uuid AS queued \gset
SELECT is(status,'WAITING','automatic queue') FROM sponsorship.my_bookings WHERE id=:'queued';
UPDATE sponsorship.sponsorship_placements SET status='CANCELLED' WHERE id=(SELECT id FROM sponsorship.occupied LIMIT 1);
SELECT sponsorship.promote();
SELECT is(status,'HELD','promotion after release') FROM sponsorship.my_bookings WHERE id=:'queued';
SELECT is((SELECT count(*) FROM sponsorship.occupied),9::bigint,'nine places');
UPDATE sponsorship.sponsorship_placements SET starts=now()-interval '22 days',ends=now()+interval '192 hours',status='PAID' WHERE id=:'queued';
SELECT ok(renewable,'priority begins eight days before') FROM sponsorship.my_bookings WHERE id=:'queued';
SELECT is(sponsorship.capacity_check(0,now()+interval '9 days',now()+interval '10 days',false),'AVAILABLE','one priority claim does not block eight free places');
SELECT sponsorship.reserve(null,null,:'queued',gen_random_uuid(),false)::uuid AS renewed \gset
SELECT is(starts,now()+interval '192 hours','adjacent renewal') FROM sponsorship.my_bookings WHERE id=:'renewed';
UPDATE sponsorship.sponsorship_placements SET ends=now()+interval '24 hours' WHERE id=:'queued';
SELECT is(sponsorship.reserve(null,null,:'queued',gen_random_uuid(),false),'WINDOW_CLOSED','exclusive cutoff');
SET LOCAL "request.jwt.claim.sub"='00000000-0000-0000-0000-000000000072';
SELECT is((SELECT count(*) FROM sponsorship.my_bookings),0::bigint,'private bookings');
SELECT * FROM finish();
ROLLBACK;
