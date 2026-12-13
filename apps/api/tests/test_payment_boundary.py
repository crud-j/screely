"""Exercise the B1 read and write paths on a rolled-back local Supabase fixture."""

import asyncio
import os
from pathlib import Path
from types import SimpleNamespace
from uuid import UUID, uuid4

import pytest
from fastapi import HTTPException, Request
from sqlalchemy import Connection, create_engine, text
from sqlalchemy.engine import make_url

from modules.sponsorships import reservations, simulation


def test_payment_boundary() -> None:
    if not os.getenv("SCREELY_PAYMENT_TEST"):
        pytest.skip("local Supabase fixture")
    url = make_url(os.environ["DATABASE_URL"])
    assert (url.host, url.port, url.database) == ("127.0.0.1", 54322, "postgres")
    engine = create_engine(url.set(drivername="postgresql+pg8000", query={}))
    try:
        with engine.connect() as db:
            asyncio.run(exercise(db))
    finally:
        engine.dispose()


async def exercise(db: Connection) -> None:
    owner, other, mod, admin = (uuid4() for _ in range(4))
    slug = "boundary-" + owner.hex[:12]
    image = uuid4()
    bindings = SimpleNamespace(
        SCREELY_ENV="local-db", SIMULATOR_KEY="fixture" * 6, SIMULATED_CHECKOUT_ENABLED="true"
    )
    request = Request({"type": "http", "env": bindings})
    env = simulation.sandbox(request)

    def actor(uid: UUID) -> None:
        db.execute(text("SET LOCAL ROLE screely_workflow"))
        db.execute(text("SELECT set_config('request.jwt.claim.sub',:u,true)"), {"u": str(uid)})

    def inventory_blocked() -> bool:
        db.execute(text("RESET ROLE"))
        path = Path(__file__).parents[3] / "scripts/verification/payment-inventory.sql"
        statement = path.read_text().split("BEGIN READ ONLY;")[1].split(r"\gset")[0]
        return bool(db.execute(text(statement)).one().blocked)

    for uid, role in [
        (owner, "developer"),
        (other, "developer"),
        (mod, "moderator"),
        (admin, "administrator"),
    ]:
        db.execute(text("INSERT INTO auth.users(id) VALUES (:u)"), {"u": uid})
        db.execute(
            text("INSERT INTO public.user_roles VALUES (:u,:role)"), {"u": uid, "role": role}
        )
    db.execute(text("SELECT set_config('request.jwt.claim.sub',:u,true)"), {"u": str(owner)})
    assert db.scalar(text("SELECT workflow.save_profile(:slug,'Test','QA')"), {"slug": slug}) == 200
    app = db.scalar(
        text("""INSERT INTO public.apps(slug,name,summary,description,status,developer_slug)
        VALUES(:slug,'Test','Test','QA','PUBLISHED',:slug) RETURNING id"""),
        {"slug": slug},
    )
    db.execute(
        text("""INSERT INTO workflow.ownership_checks
        (app_id,developer,store,external_id,matched,method,status)
        VALUES(:app,:slug,'manual','',false,'publisher','APPROVED')"""),
        {"app": app, "slug": slug},
    )
    db.execute(
        text("""INSERT INTO discovery.screenshots
        (id,app,storage_key,alt,description,source,platform,device,width,height,position,status)
        VALUES(:image,:slug,:slug,'Screen','Example','QA','ios','Phone',360,640,1,'APPROVED')"""),
        {"image": image, "slug": slug},
    )
    campaign = db.scalar(
        text("SELECT sponsorship.submit_card(:slug,'Gold',null,'Example',:image)"),
        {"image": image, "slug": slug},
    )
    assert campaign
    args = {"cid": campaign}
    db.execute(
        text("UPDATE sponsorship.campaign_versions SET status='APPROVED' WHERE campaign=:cid"), args
    )
    pid = UUID(
        str(
            db.scalar(
                text("""SELECT sponsorship.reserve(:cid,now()+interval '2 days',
        null,gen_random_uuid(),false)"""),
                args,
            )
        )
    )
    cmd = simulation.Command(key=uuid4())

    for statement in [
        "UPDATE sponsorship.campaign_versions SET status='PENDING' WHERE campaign=:cid",
        "UPDATE workflow.ownership_checks SET status='REJECTED' WHERE app_id=:app",
        "UPDATE sponsorship.sponsorship_placements SET deadline=now() WHERE id=:pid",
    ]:
        point = db.begin_nested()
        db.execute(text(statement), {**args, "app": app, "pid": pid})
        actor(owner)
        assert not (await reservations.placement(db, pid, request))["checkout_enabled"]
        with pytest.raises(HTTPException) as denied:
            await simulation.checkout(db, pid, cmd, env)
        assert denied.value.status_code == 409
        point.rollback()

    # Legacy tables are populated entirely in this test transaction.
    legacy = db.begin_nested()
    actor(owner)
    tid = db.scalar(
        text("""SELECT tid FROM sponsorship.open_polar(
        :pid,:key,:env,gen_random_uuid(),4900)"""),
        {"pid": pid, "key": cmd.key, "env": env},
    )
    assert tid
    db.execute(text("RESET ROLE"))
    db.execute(
        text("UPDATE sponsorship.polar_sessions SET checkout=gen_random_uuid() WHERE attempt=:id"),
        {"id": tid},
    )
    assert inventory_blocked()
    actor(owner)
    term = await reservations.placement(db, pid, request)
    assert term["polar_pending"] and not term["polar_enabled"] and not term["checkout_enabled"]
    receipt = (await simulation.subscriptions(db, env, request))[0]
    assert (await simulation.order(db, receipt["order_id"], env))["polar"]
    with pytest.raises(HTTPException) as other_environment:
        await simulation.order(db, receipt["order_id"], "staging")
    assert other_environment.value.status_code == 404
    with pytest.raises(HTTPException):
        await simulation.checkout(db, pid, cmd, env)
    actor(admin)
    with pytest.raises(HTTPException):
        await simulation.simulate(
            db, tid, simulation.Outcome(key=uuid4(), result="PAID"), env, request
        )
    assert (await simulation.reconcile(db, env))["repaired"] == 0
    db.execute(text("RESET ROLE"))
    assert db.scalar(
        text("""SELECT sponsorship.resolve_polar(attempt,environment,checkout,product,
        gen_random_uuid(),cents,:event,'PAID',now())
        FROM sponsorship.polar_work WHERE attempt=:id"""),
        {"id": tid, "event": str(uuid4())},
    )
    assert not inventory_blocked()
    actor(owner)
    with pytest.raises(HTTPException):
        await simulation.cancel(db, pid, env)
    actor(admin)
    with pytest.raises(HTTPException):
        await simulation.refund(db, tid, simulation.Refund(reason="Fixture"), env)
    assert not inventory_blocked()
    db.execute(
        text("UPDATE sponsorship.polar_sessions SET refund_reason='Fixture' WHERE attempt=:id"),
        {"id": tid},
    )
    assert inventory_blocked()
    legacy.rollback()

    actor(owner)
    assert (await reservations.history(db, campaign, request))[0]["checkout_enabled"]
    bindings.SIMULATED_CHECKOUT_ENABLED = "false"
    assert not (await reservations.placement(db, pid, request))["checkout_enabled"]
    assert not (await simulation.subscriptions(db, env, request))[0]["checkout_enabled"]
    bindings.SIMULATED_CHECKOUT_ENABLED = "true"
    receipt = await simulation.checkout(db, pid, cmd, env)
    oid, tid = receipt["order_id"], receipt["attempt"]
    for uid in (other, mod):
        actor(uid)
        with pytest.raises(HTTPException) as hidden:
            await reservations.placement(db, pid, request)
        assert hidden.value.status_code == 404
        with pytest.raises(HTTPException) as missing:
            await simulation.order(db, oid, env)
        assert missing.value.status_code == 404
        with pytest.raises(HTTPException):
            await simulation.checkout(db, pid, cmd, env)

    bindings.SIMULATED_CHECKOUT_ENABLED = "false"
    actor(admin)
    decision = simulation.Outcome(key=uuid4(), result="PAID", delay=True)
    assert await simulation.simulate(db, tid, decision, env, request) == {"pending": True}
    assert (await simulation.reconcile(db, env))["repaired"] == 1
    actor(owner)
    assert (await simulation.order(db, oid, env))["payment_status"] == "PAID"
    actor(admin)
    assert await simulation.refund(db, tid, simulation.Refund(reason="Fixture"), env) == {
        "ok": True
    }
    actor(owner)
    assert (await simulation.order(db, oid, env))["refunded_at"]
    assert not inventory_blocked()
