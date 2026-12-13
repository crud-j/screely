import asyncio
import base64
import hmac
import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from http import HTTPMethod
from time import time
from typing import Any
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import text
from sqlalchemy.engine import Connection

from database.hyperdrive import transaction
from dependencies.limits import write_limit
from modules.developers.access import Database
from modules.discovery.routes import Row, changed, rows
from modules.sponsorships.routes import Page
from modules.sponsorships.simulation import Sandbox

router = APIRouter(prefix="/api/v1", tags=["notifications"])


@router.get("/notifications")
async def inbox(db: Database, page: Page = 1) -> list[Row]:
    return rows(
        db,
        """SELECT * FROM sponsorship.inbox
        ORDER BY created_at DESC,id LIMIT 30 OFFSET :offset""",
        offset=(page - 1) * 30,
    )


@router.post("/notifications/{nid}/read", dependencies=[write_limit])
async def mark_read(db: Database, nid: UUID) -> Row:
    return changed(db.scalar(text("SELECT sponsorship.mark_read(:nid)"), {"nid": nid}))


@asynccontextmanager
async def jobs(env: Any) -> AsyncIterator[Connection]:
    async with transaction(env.HYPERDRIVE) as db:
        db.execute(text("SET LOCAL ROLE screely_jobs"))
        yield db


def enabled(env: Any) -> bool:
    return (
        getattr(env, "SCREELY_ENV", None) in {"local-db", "ci", "staging"}
        and len(getattr(env, "SIMULATOR_KEY", "") or "") >= 32
    )


async def tick(env: Any) -> None:
    if not enabled(env):
        return
    async with jobs(env) as db:
        ids = db.scalars(text("SELECT sponsorship.tick(:env)"), {"env": env.SCREELY_ENV}).all()
    for nid in ids:
        await env.NOTICES.send(str(nid))


async def send_test(env: Any, nid: UUID, notice: Row) -> str:
    if env.SCREELY_ENV in ("local-db", "ci"):
        return "capture-" + str(nid)
    if env.SCREELY_ENV != "staging" or not getattr(env, "RESEND_API_KEY", None):
        raise RuntimeError("Test delivery unavailable")
    from workers import fetch

    recipient = "delivered+" + nid.hex + "@resend.dev"
    deadline = notice["deadline"]
    message = "Screely sponsorship test · " + notice["kind"]
    if deadline:
        message += ". Deadline " + deadline.isoformat()
    async with asyncio.timeout(8):
        response = await fetch(
            "https://api.resend.com/emails",
            method=HTTPMethod.POST,
            redirect="manual",
            headers={
                "Authorization": "Bearer " + env.RESEND_API_KEY,
                "Content-Type": "application/json",
                "Idempotency-Key": "screely/" + str(nid),
            },
            body=json.dumps(
                {
                    "from": "Screely <onboarding@resend.dev>",
                    "to": [recipient],
                    "subject": "Screely staging notice",
                    "text": message,
                }
            ),
        )
        if response.status != 200:
            raise RuntimeError("Resend test failed")
        return str(UUID(json.loads(await response.text())["id"]))


async def consume(env: Any, nid: UUID) -> None:
    if not enabled(env):
        return
    async with jobs(env) as db:
        claimed = rows(db, "SELECT * FROM sponsorship.take_notice(:id)", id=nid)
    if not claimed:
        return
    remote = await send_test(env, nid, claimed[0])
    async with jobs(env) as db:
        db.execute(text("SELECT sponsorship.delivered(:id,:remote)"), {"id": nid, "remote": remote})


def valid_signature(secret: str, eid: str, stamp: str, header: str, raw: bytes) -> bool:
    try:
        if not secret or not eid or abs(time() - int(stamp)) > 300:
            return False
        key = base64.b64decode(secret.removeprefix("whsec_"), validate=True)
        body = eid.encode() + b"." + stamp.encode() + b"." + raw
        expected = b"v1," + base64.b64encode(hmac.digest(key, body, "sha256"))
        return len(key) >= 16 and any(
            hmac.compare_digest(part.encode(), expected) for part in header.split()
        )
    except ValueError:
        return False


@router.post("/webhooks/resend")
async def delivery(request: Request, env: Sandbox) -> Row:
    bindings = request.scope["env"]
    raw = await request.body()
    headers = request.headers
    eid = headers.get("svix-id", "")
    if not valid_signature(
        getattr(bindings, "RESEND_WEBHOOK_SECRET", ""),
        eid,
        headers.get("svix-timestamp", ""),
        headers.get("svix-signature", ""),
        raw,
    ):
        raise HTTPException(403, "Invalid callback.")
    try:
        data = json.loads(raw)
        outcome = data["type"]
        remote = data["data"]["email_id"]
        if not isinstance(remote, str):
            raise ValueError
    except (KeyError, TypeError, ValueError) as error:
        raise HTTPException(422, "Invalid event.") from error
    if outcome not in ("email.bounced", "email.delivered", "email.delivery_delayed"):
        return {"ok": True}
    async with jobs(bindings) as db:
        if not db.scalar(
            text("SELECT sponsorship.delivery_event(:id,:remote,:kind)"),
            {"id": eid, "remote": remote, "kind": outcome},
        ):
            raise HTTPException(409, "Pending delivery.")
    return {"ok": True}
