"""Read-only verification of historical sandbox callbacks. No outbound payment client."""

import base64
import hmac
import json
from time import time
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request

from modules.discovery.routes import Row, rows
from modules.sponsorships.notices import jobs
from modules.sponsorships.simulation import Sandbox, sandbox

router = APIRouter(prefix="/api/v1", tags=["polar"], dependencies=[Depends(sandbox)])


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
        not isinstance(data.get("metadata"), dict)
        or data.get("checkout_id") != str(item["checkout"])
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


@router.post("/webhooks/payments/polar")
async def webhook(request: Request, env: Sandbox) -> Row:
    bindings = request.scope["env"]
    raw = await request.body()
    headers = request.headers
    eid = headers.get("webhook-id", "")
    if env not in ("local-db", "staging") or not signed(
        getattr(bindings, "POLAR_SANDBOX_WEBHOOK_SECRET", "") or "",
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
            """SELECT attempt,environment,checkout,product,cents,provider_order,status,refunded_at
            FROM sponsorship.polar_work
            WHERE attempt=:tid AND checkout=:session AND product=:product AND environment=:env""",
            tid=tid,
            session=session,
            product=product,
            env=env,
        )
    if not found:
        raise HTTPException(409, "Unrecognized checkout.")
    item = found[0]
    # Acknowledge only outcomes already reflected in the ledger. A new or
    # contradictory claim needs review, never a remote lookup or settlement.
    if expired:
        matches = data.get("status") == "expired" and item["status"] == "DECLINED"
    else:
        expected = "REFUNDED" if kind == "order.refunded" else "PAID"
        matches = (
            item["status"] == "PAID"
            and item["provider_order"] is not None
            and str(item["provider_order"]) == data.get("id")
            and (item["refunded_at"] is not None) == (expected == "REFUNDED")
            and order_result(data, item) == expected
        )
    if not matches:
        raise HTTPException(409, "Historical order requires review.")
    return {"ok": True}
