"""Run only against the migrated local Supabase test cluster."""

# ruff: noqa: E501
import os
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url


@pytest.mark.parametrize("same_app", [False, True])
def test_booking_race(same_app: bool) -> None:
    if not os.getenv("SCREELY_RACE_TEST"):
        pytest.skip("local Supabase fixture")
    url = make_url(os.environ["DATABASE_URL"])
    assert (url.host, url.port, url.database) == ("127.0.0.1", 54322, "postgres")
    engine = create_engine(url.set(drivername="postgresql+pg8000", query={}))
    actor = uuid4()
    dev = "race-" + actor.hex[:12]
    barrier = Barrier(2)
    try:
        with engine.begin() as db:
            db.execute(text("INSERT INTO auth.users(id) VALUES (:u)"), {"u": actor})
            db.execute(text("INSERT INTO public.user_roles VALUES (:u,'developer')"), {"u": actor})
            db.execute(
                text("SELECT set_config('request.jwt.claim.sub',:u,true)"), {"u": str(actor)}
            )
            assert (
                db.scalar(text("SELECT workflow.save_profile(:d,'Race','QA')"), {"d": dev}) == 200
            )
            for n in range(1 if same_app else 10):
                slug = dev + "-" + str(n)
                args = {"s": slug, "d": dev, "img": uuid4()}
                app = db.scalar(
                    text("""INSERT INTO public.apps(slug,name,summary,description,status,developer_slug)
                    VALUES(:s,'Race','Test','QA','PUBLISHED',:d) RETURNING id"""),
                    args,
                )
                db.execute(
                    text("""INSERT INTO workflow.ownership_checks
                    (app_id,developer,store,external_id,matched,method,status)
                    VALUES(:app,:d,'manual','',false,'publisher','APPROVED')"""),
                    {"app": app, "d": dev},
                )
                db.execute(
                    text("""INSERT INTO discovery.screenshots
                    (id,app,storage_key,alt,description,source,platform,device,width,height,position,status)
                    VALUES(:img,:s,:s,'Screen','Example','QA','ios','Phone',360,640,1,'APPROVED')"""),
                    args,
                )
                for plan in ["Silver", "Diamond"] if same_app else ["Gold"]:
                    db.scalar(
                        text("SELECT sponsorship.submit_card(:s,:plan,null,'Example',:img)"),
                        {**args, "plan": plan},
                    )
            ids = db.scalars(
                text("SELECT id FROM sponsorship.owner_campaigns WHERE developer=:d"), {"d": dev}
            ).all()
            assert len(ids) == (2 if same_app else 10)
            db.execute(
                text("""UPDATE sponsorship.campaign_versions SET status='APPROVED'
              WHERE campaign IN (SELECT id FROM sponsorship.sponsorships WHERE developer=:d)"""),
                {"d": dev},
            )

        def reserve(index: int) -> str:
            with engine.begin() as db:
                db.execute(text("SET LOCAL ROLE screely_workflow"))
                db.execute(
                    text("SELECT set_config('request.jwt.claim.sub',:u,true)"), {"u": str(actor)}
                )
                if index >= len(ids) - 2:
                    barrier.wait(timeout=10)
                result = str(
                    db.scalar(
                        text("""SELECT sponsorship.reserve(:cid,'2093-08-20 00:00Z',
                    null,gen_random_uuid(),true)"""),
                        {"cid": ids[index]},
                    )
                )
                if result == "APP_BOOKING_OVERLAP":
                    return result
                return str(
                    db.scalar(
                        text("SELECT status FROM sponsorship.my_bookings WHERE id=:pid"),
                        {"pid": result},
                    )
                )

        for n in range(len(ids) - 2):
            assert reserve(n) == "HELD"
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(reserve, [len(ids) - 2, len(ids) - 1]))
        assert sorted(results) == sorted(["HELD", "APP_BOOKING_OVERLAP" if same_app else "WAITING"])
    finally:
        with engine.begin() as db:
            for stmt in [
                """DELETE FROM sponsorship.notifications WHERE placement IN
                   (SELECT id FROM sponsorship.sponsorship_placements WHERE campaign IN
                   (SELECT id FROM sponsorship.sponsorships WHERE developer=:d))""",
                """DELETE FROM sponsorship.sponsorship_placements WHERE campaign IN
                  (SELECT id FROM sponsorship.sponsorships WHERE developer=:d)""",
                "DELETE FROM sponsorship.sponsorships WHERE developer=:d",
                "DELETE FROM workflow.ownership_checks WHERE developer=:d",
                "DELETE FROM discovery.screenshots WHERE app IN (SELECT slug FROM public.apps WHERE developer_slug=:d)",
                "DELETE FROM public.apps WHERE developer_slug=:d",
                "DELETE FROM public.developer_profiles WHERE slug=:d",
                "DELETE FROM auth.users WHERE id=:u",
            ]:
                db.execute(text(stmt), {"d": dev, "u": actor})
        engine.dispose()
