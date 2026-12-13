"""One-time Polar sandbox checkouts. No production API, return URL or credentials."""

import asyncio
import base64
import hmac
import json
import logging
from datetime import UTC, datetime
from http import HTTPMethod
from time import time
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import text

from dependencies.limits import write_limit
from modules.developers.access import Actor, as_actor, require_role
from modules.discovery.routes import Row, rows
from modules.sponsorships.notices import jobs
from modules.sponsorships.reservations import booking
from modules.sponsorships.simulation import Command, Sandbox, sandbox

router = APIRouter(prefix="/api/v1", tags=["polar"], dependencies=[Depends(sandbox)])
log = logging.getLogger(__name__)
PRICES = {"Silver": 1900, "Gold": 4900, "Diamond": 9900}
WEB = {
    "local-db": "http://127.0.0.1:3000",
    "staging": "https://screely-web-staging.screely-staging.workers.dev",
}


def configured(env: Any) -> bool:
    return bool(
        getattr(env, "SCREELY_ENV", "") in WEB
        and getattr(env, "POLAR_SANDBOX_TOKEN", "")
        and getattr(env, "POLAR_SANDBOX_WEBHOOK_SECRET", "")
        and all(getattr(env, f"POLAR_{p.upper()}_PRODUCT", "") for p in PRICES)
    )


async def provider(env: Any, path: str, payload: Row | None = None) -> Row:
    from workers import fetch

    if not configured(env):
        raise HTTPException(503, "Polar sandbox unavailable.")
    try:
        async with asyncio.timeout(6):
            response = await fetch(
                "https://sandbox-api.polar.sh/v1/" + path,
                method=HTTPMethod.POST if payload is not None else HTTPMethod.GET,
                redirect="manual",
                headers={
                    "Authorization": "Bearer " + env.POLAR_SANDBOX_TOKEN,
                    "Content-Type": "application/json",
                    "X-Polar-Version": "2026-10",
                },
                body=json.dumps(payload) if payload is not None else None,
            )
            if not response.ok:
                log.warning("Sandbox provider returned HTTP %s", response.status)
                raise ValueError
            result = json.loads(await response.text())
            if not isinstance(result, dict):
                raise ValueError
            return result
    except Exception as error:
        raise HTTPException(502, "Polar sandbox unavailable. Check your booking.") from error


@router.post("/placements/{pid}/polar", dependencies=[write_limit])
async def checkout(request: Request, pid: UUID, actor: Actor, cmd: Command, env: Sandbox) -> Row:
    bindings = request.scope["env"]
    if not configured(bindings):
        raise HTTPException(503, "Polar sandbox is disabled.")
    async with as_actor(request, actor) as db:
        require_role(db, "developer")
        term = booking(db, pid)
        plan = term["plan"]
        price = PRICES[plan]
        product = UUID(getattr(bindings, f"POLAR_{plan.upper()}_PRODUCT"))
        opened = rows(
            db,
            "SELECT * FROM sponsorship.open_polar(:id,:key,:env,:product,:price)",
            id=pid,
            key=cmd.key,
            env=env,
            product=product,
            price=price,
        )
        if not opened:
            raise HTTPException(409, "Check the reservation, approval and payment status.")
        attempt, session = opened[0]["tid"], opened[0]["session_id"]
    # Never hold the inventory lock or a database connection during provider calls.
    metadata = {"environment": env, "attempt": str(attempt)}
    if session:
        data = await provider(bindings, f"checkouts/{session}")
    else:
        data = await provider(
            bindings,
            "checkouts/",
            {
                "products": [str(product)],
                "currency": "usd",
                "allow_discount_codes": False,
                "metadata": metadata,
                "success_url": WEB[env] + "/dashboard/subscriptions",
                "return_url": WEB[env] + "/dashboard/subscriptions",
            },
        )
    if (
        data.get("status") != "open"
        or data.get("metadata") != metadata
        or data.get("amount") != price
        or data.get("currency") != "usd"
        or data.get("product_id") != str(product)
        or data["product"]["is_recurring"]
        or not data["url"].startswith("https://sandbox.polar.sh/")
        or (session and str(session) != data["id"])
    ):
        raise HTTPException(409, "Checkout unavailable. Refresh the booking.")
    if not session:
        async with jobs(bindings) as db:
            if not db.scalar(
                text("""
                UPDATE sponsorship.polar_sessions SET checkout=:session
                WHERE attempt=:attempt AND checkout IS NULL
                  AND created_at>now()-interval '2 minutes'
                RETURNING attempt"""),
                {"attempt": attempt, "session": UUID(data["id"])},
            ):
                raise HTTPException(409, "Refresh the booking.")
    return {"url": data["url"]}


def signed(secret: str, eid: str, stamp: str, signature: str, raw: bytes) -> bool:
    if len(secret) < 16 or not eid or len(eid) > 200 or not stamp.isascii() or not stamp.isdigit():
        return False
    if len(stamp) > 12 or abs(int(stamp) - time()) > 300:
        return False
    message = f"{eid}.{int(stamp)}.".encode() + raw
    keys = [secret.encode()]
    encoded = secret.removeprefix("whsec_")
    try:
        decoded = base64.b64decode(encoded + "=" * (-len(encoded) % 4), validate=True)
        if len(decoded) >= 16:
            keys.append(decoded)
    except ValueError:
        pass
    for key in keys:
        expected = b"v1," + base64.b64encode(hmac.digest(key, message, "sha256"))
        if any(hmac.compare_digest(expected, s.encode()) for s in signature.split()):
            return True
    return False


def order_result(data: Row, item: Row) -> str:
    # A fixed price can include sales tax. Polar reports the refundable
    # principal separately from tax, even for an inclusive price.
    net, tax, total = data.get("net_amount"), data.get("tax_amount"), data.get("total_amount")
    if (
        data.get("checkout_id") != str(item["checkout"])
        or data.get("product_id") != str(item["product"])
        or data.get("subscription_id") is not None
        or data.get("currency") != "usd"
        or type(net) is not int
        or type(tax) is not int
        or type(total) is not int
        or net <= 0
        or tax < 0
        or net + tax != total
        or item["cents"] not in (net, total)
        or data.get("discount_amount") != 0
        or data.get("metadata", {}).get("attempt") != str(item["attempt"])
        or data.get("metadata", {}).get("environment") != item["environment"]
    ):
        raise HTTPException(409, "Order does not match reservation.")
    if (
        data.get("status") == "paid"
        and data.get("paid") is True
        and data.get("refunded_amount") == 0
        and data.get("refunded_tax_amount") == 0
    ):
        return "PAID"
    if (
        data.get("status") == "refunded"
        and data.get("refunded_amount") == net
        and data.get("refunded_tax_amount") == tax
    ):
        return "REFUNDED"
    raise HTTPException(409, "Awaiting payment or full refund.")


async def resolve(env: Any, item: Row, eid: str, order: Row | None = None) -> None:
    result = order_result(order, item) if order else "DECLINED"
    if order and order["tax_amount"]:
        # The order does not carry tax_behavior. Check the authoritative
        # checkout before deciding whether the quote includes tax.
        session = await provider(env, f"checkouts/{item['checkout']}")
        behavior = session.get("tax_behavior")
        quoted = order["total_amount"] if behavior == "inclusive" else order["net_amount"]
        if (
            behavior not in ("inclusive", "exclusive")
            or quoted != item["cents"]
            or session.get("id") != str(item["checkout"])
            or session.get("amount") != quoted
            or session.get("product_id") != str(item["product"])
            or session.get("currency") != "usd"
            or any(session.get(k) != order[k] for k in ("net_amount", "tax_amount", "total_amount"))
        ):
            raise HTTPException(409, "Taxed order does not match checkout.")
    async with jobs(env) as db:
        if not db.scalar(
            text("""
            SELECT sponsorship.resolve_polar(:attempt,:environment,:checkout,:product,
             :remote,:cents,:event,:result,:paid_at)"""),
            {
                **item,
                "event": eid,
                "result": result,
                "remote": UUID(order["id"]) if order else None,
                "paid_at": datetime.fromisoformat(order["created_at"]) if order else None,
            },
        ):
            raise HTTPException(409, "Unrecognized sandbox transaction.")


@router.post("/webhooks/payments/polar")
async def webhook(request: Request, env: Sandbox) -> Row:
    bindings = request.scope["env"]
    raw = await request.body()
    headers = request.headers
    eid = headers.get("webhook-id", "")
    if not configured(bindings) or not signed(
        bindings.POLAR_SANDBOX_WEBHOOK_SECRET,
        eid,
        headers.get("webhook-timestamp", ""),
        headers.get("webhook-signature", ""),
        raw,
    ):
        raise HTTPException(403, "Invalid signature.")
    try:
        event = json.loads(raw)
        kind = event["type"]
        data = event["data"]
        if kind not in ("order.paid", "order.refunded", "checkout.expired"):
            return {"ok": True}
        meta = data.get("metadata") or {}
        if meta.get("environment") != env:
            # Local test sessions share this sandbox. Never settle a different environment.
            return {"ignored": True}
        tid = UUID(str(meta["attempt"]))
        expired = kind == "checkout.expired"
        session = UUID(str(data["id"] if expired else data["checkout_id"]))
        product = UUID(str(data["product_id"]))
    except (ValueError, KeyError, TypeError, AttributeError) as error:
        raise HTTPException(422, "Invalid event.") from error
    async with jobs(bindings) as db:
        found = rows(
            db,
            """SELECT * FROM sponsorship.polar_work
            WHERE attempt=:tid AND checkout=:session AND product=:product AND environment=:env""",
            tid=tid,
            session=session,
            product=product,
            env=env,
        )
    if not found:
        raise HTTPException(409, "Unrecognized checkout.")
    item = found[0]
    if expired:
        if data.get("status") != "expired":
            raise HTTPException(409, "Unexpected checkout status.")
        await resolve(bindings, item, eid)
    else:
        if order_result(data, item) != ("PAID" if kind == "order.paid" else "REFUNDED"):
            raise HTTPException(409, "Unexpected order status.")
        await resolve(bindings, item, eid, data)
    return {"ok": True}


async def sync_item(env: Any, item: Row) -> None:
    session = item["checkout"]
    if session is None:
        # A creation request that never returned a link cannot be paid.
        if (datetime.now(UTC) - item["created_at"]).total_seconds() > 120:
            await resolve(env, item, "abandoned:" + str(item["attempt"]))
        return
    orders = await provider(env, f"orders/?checkout_id={session}")
    if not orders["items"]:
        checkout_data = await provider(env, f"checkouts/{session}")
        if checkout_data["status"] == "expired":
            await resolve(env, item, "expired:" + str(session))
        return
    if len(orders["items"]) != 1:
        raise HTTPException(409, "Check duplicate orders.")
    order = orders["items"][0]
    result = order_result(order, item)
    await resolve(env, item, "sync:" + order["id"] + ":" + result, order)
    if result == "PAID" and item["refund_reason"] and not item["refunded_at"]:
        # Only issue a full refund. Re-read the authoritative order on the next
        # pass before retrying after a lost response. Never refund a partial amount.
        if (
            order["id"] != str(item["provider_order"])
            or order["refundable_amount"] != order["net_amount"]
            or order["refundable_tax_amount"] != order["tax_amount"]
        ):
            raise HTTPException(409, "Check refundable amount.")
        await provider(
            env,
            "refunds/",
            {"order_id": order["id"], "reason": "customer_request", "amount": order["net_amount"]},
        )


async def reconcile_polar(env: Any) -> None:
    if not configured(env):
        return
    async with jobs(env) as db:
        pending = rows(
            db,
            """WITH due AS (
          SELECT attempt FROM sponsorship.polar_work WHERE environment=:env
           AND refunded_at IS NULL AND (status='PROCESSING' OR refund_reason IS NOT NULL
               OR (status='PAID' AND ends>now()
                   AND (checked_at IS NULL OR checked_at<now()-interval '1 hour')))
           AND (checked_at IS NULL OR checked_at<now()-interval '2 minutes')
           ORDER BY checked_at NULLS FIRST,created_at LIMIT 5
        ), claim AS (
          UPDATE sponsorship.polar_sessions SET checked_at=now()
          WHERE attempt IN (SELECT * FROM due)
           AND (checked_at IS NULL OR checked_at<now()-interval '2 minutes') RETURNING attempt
        ) SELECT p.* FROM sponsorship.polar_work p JOIN claim USING(attempt)""",
            env=env.SCREELY_ENV,
        )
    for item in pending:
        try:
            await sync_item(env, item)
        except Exception:
            log.warning("Sandbox payment requires reconciliation")
