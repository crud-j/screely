"""Isolated checkout simulator. No payment instruments or external payment network."""

import hmac
from typing import Annotated, Any, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import text
from sqlalchemy.engine import Connection

from dependencies.limits import write_limit
from modules.developers.access import Database, as_actor, require_role
from modules.discovery.routes import Row, changed, rows
from modules.sponsorships.routes import Page


def enabled(bindings: Any) -> bool:
    key = getattr(bindings, "SIMULATOR_KEY", "")
    return (
        getattr(bindings, "SCREELY_ENV", "") in {"local-db", "ci", "staging"}
        and isinstance(key, str)
        and len(key) >= 32
    )


def sandbox(request: Request) -> str:
    bindings = request.scope.get("env")
    if not enabled(bindings):
        raise HTTPException(404, "Simulator disabled.")
    return str(request.scope["env"].SCREELY_ENV)


def checkout_enabled(request: Request) -> bool:
    bindings = request.scope.get("env")
    return enabled(bindings) and getattr(bindings, "SIMULATED_CHECKOUT_ENABLED", "") == "true"


def require_checkout(request: Request) -> None:
    if not checkout_enabled(request):
        raise HTTPException(404, "Simulated checkout is paused.")


# All three owner reads use the same scoped views and the database clock.
# The checkout function rechecks the hold and eligibility under the inventory lock.
CHECKOUT_CAPABILITY = """
    :enabled AND r.status='HELD' AND r.deadline>now() AND r.ends>now()
    AND NOT EXISTS (SELECT FROM sponsorship.polar_ledger WHERE placement=r.id)
    AND EXISTS (SELECT FROM sponsorship.cards WHERE id=r.campaign AND own
                AND verified AND image IS NOT NULL AND status='APPROVED')
    AS checkout_enabled"""


Sandbox = Annotated[str, Depends(sandbox)]
router = APIRouter(prefix="/api/v1", tags=["simulation"], dependencies=[Depends(sandbox)])


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid")
    key: UUID


class Outcome(Command):
    result: Literal["PAID", "DECLINED"]
    delay: bool = False


class Callback(BaseModel):
    model_config = ConfigDict(extra="forbid")
    provider: Literal["simulated"]
    env: Literal["local-db", "ci", "staging"]
    event: UUID
    tid: UUID
    ref: UUID
    cost: int = Field(gt=0, strict=True)
    cur: Literal["USD"]
    decision: Literal["PAID", "DECLINED"]


class Plan(BaseModel):
    plan: Literal["Silver", "Gold", "Diamond"]


class Refund(BaseModel):
    reason: str = Field(min_length=1, max_length=300)


def signature(key: str, payload: bytes) -> str:
    return hmac.digest(key.encode(), payload, "sha256").hex()


def verify(key: str, env: str, payload: bytes, provided: str) -> Callback:
    if not hmac.compare_digest(signature(key, payload).encode(), provided.encode()):
        raise HTTPException(403, "Invalid signature.")
    try:
        event = Callback.model_validate_json(payload)
    except ValidationError as error:
        raise HTTPException(422, "Invalid callback.") from error
    if event.env != env:
        raise HTTPException(403, "Wrong environment.")
    return event


def settle(db: Connection, event: Callback) -> Row:
    success = db.scalar(
        text("SELECT sponsorship.settle(:env,:event,:tid,:ref,:cost,:cur,:decision)"),
        event.model_dump(),
    )
    if not success:
        raise HTTPException(409, "Unrecognized transaction.")
    return {"ok": True}


@router.post("/webhooks/payments/simulated")
async def webhook(request: Request, env: Sandbox) -> Row:
    raw = await request.body()
    event = verify(
        request.scope["env"].SIMULATOR_KEY, env, raw, request.headers.get("x-screely-signature", "")
    )
    async with as_actor(request, UUID(int=0)) as db:
        return settle(db, event)


@router.post("/placements/{pid}/checkout", dependencies=[Depends(require_checkout), write_limit])
async def checkout(db: Database, pid: UUID, cmd: Command, env: Sandbox) -> Row:
    require_role(db, "developer")
    attempt = db.scalar(
        text("""SELECT sponsorship.checkout(:pid,:key,:env)
            WHERE NOT EXISTS (SELECT FROM sponsorship.polar_ledger WHERE placement=:pid)"""),
        {"pid": pid, "key": cmd.key, "env": env},
    )
    if not attempt:
        raise HTTPException(409, "Check hold, campaign approval and payment status.")
    return rows(
        db, "SELECT * FROM sponsorship.receipts WHERE id=:id AND environment=:env", id=pid, env=env
    )[0]


@router.get("/orders/{oid}")
async def order(db: Database, oid: UUID, env: Sandbox) -> Row:
    found = rows(
        db,
        """SELECT r.*,p.attempt IS NOT NULL AS polar,p.refund_pending
           FROM sponsorship.receipts r LEFT JOIN sponsorship.polar_ledger p ON p.attempt=r.attempt
           WHERE r.order_id=:id AND r.environment=:env""",
        id=oid,
        env=env,
    )
    if not found:
        raise HTTPException(404, "Unknown order.")
    return found[0]


@router.get("/subscriptions")
async def subscriptions(db: Database, env: Sandbox, request: Request, page: Page = 1) -> list[Row]:
    return rows(
        db,
        f"""SELECT r.*,p.attempt IS NOT NULL AS polar,p.refund_pending,{CHECKOUT_CAPABILITY}
        FROM sponsorship.receipts r
        LEFT JOIN sponsorship.polar_ledger p ON p.attempt=r.attempt
        WHERE environment IS NULL OR environment=:env
       ORDER BY starts DESC,id LIMIT 20 OFFSET :offset""",
        env=env,
        enabled=checkout_enabled(request),
        offset=20 * (page - 1),
    )


@router.post("/subscriptions/{cid}/change-plan", dependencies=[write_limit])
async def change(db: Database, cid: UUID, choice: Plan) -> Row:
    return changed(
        db.scalar(
            text("SELECT sponsorship.subscription_change(:id,:tier)"),
            {"id": cid, "tier": choice.plan},
        )
    )


@router.post("/subscriptions/{cid}/cancel-renewal", dependencies=[write_limit])
async def stop(db: Database, cid: UUID) -> Row:
    return changed(db.scalar(text("SELECT sponsorship.subscription_change(:id,null)"), {"id": cid}))


@router.post("/placements/{pid}/cancel", dependencies=[write_limit])
async def cancel(db: Database, pid: UUID, env: Sandbox) -> Row:
    status = db.scalar(
        text("""SELECT sponsorship.cancel_term(:id,null,null) FROM sponsorship.receipts r
            WHERE r.id=:id AND (r.environment IS NULL OR r.environment=:env)
            AND NOT EXISTS (SELECT FROM sponsorship.polar_ledger p
                            WHERE p.placement=r.id AND p.status<>'DECLINED')"""),
        {"id": pid, "env": env},
    )
    if not status:
        raise HTTPException(409, "Check your payment status before cancelling.")
    return {"status": status}


@router.get("/admin/payments")
async def payments(db: Database, env: Sandbox, page: Page = 1) -> list[Row]:
    require_role(db, "administrator")
    return rows(
        db,
        """SELECT a.*,p.attempt IS NOT NULL AS polar,p.refund_pending
        FROM sponsorship.admin_payments a
        LEFT JOIN sponsorship.polar_ledger p ON p.attempt=a.id
        WHERE a.environment=:env
      ORDER BY created_at DESC,id LIMIT 20 OFFSET :offset""",
        env=env,
        offset=(page - 1) * 20,
    )


@router.post("/test/payments/{attempt}/outcome", dependencies=[write_limit])
async def simulate(
    db: Database, attempt: UUID, cmd: Outcome, env: Sandbox, request: Request
) -> Row:
    require_role(db, "administrator")
    if not db.scalar(
        text("SELECT sponsorship.simulate(:tid,:event,:decision,:env)"),
        {"tid": attempt, "event": cmd.key, "decision": cmd.result, "env": env},
    ):
        raise HTTPException(409, "Attempt already resolved or unavailable.")
    if cmd.delay:
        return {"pending": True}
    item = rows(db, "SELECT * FROM sponsorship.admin_payments WHERE id=:id", id=attempt)[0]
    raw = (
        Callback.model_validate(
            {
                "provider": "simulated",
                "env": env,
                "event": cmd.key,
                "tid": attempt,
                "ref": item["order_id"],
                "cost": item["cents"],
                "cur": item["currency"],
                "decision": cmd.result,
            }
        )
        .model_dump_json()
        .encode()
    )
    secret = request.scope["env"].SIMULATOR_KEY
    return settle(db, verify(secret, env, raw, signature(secret, raw)))


@router.post("/admin/payments/{attempt}/refund", dependencies=[write_limit])
async def refund(db: Database, attempt: UUID, data: Refund, env: Sandbox) -> Row:
    require_role(db, "administrator")
    return changed(
        db.scalar(
            text("""SELECT sponsorship.cancel_term(null,id,:reason)
        FROM sponsorship.admin_payments WHERE id=:id AND environment=:env
        AND NOT EXISTS (SELECT FROM sponsorship.polar_ledger WHERE attempt=:id)"""),
            {"id": attempt, "reason": data.reason, "env": env},
        )
    )


@router.post("/admin/payments/reconcile", dependencies=[write_limit])
async def reconcile(db: Database, env: Sandbox) -> Row:
    require_role(db, "administrator")
    return {"repaired": db.scalar(text("SELECT sponsorship.admin_reconcile(:env)"), {"env": env})}
