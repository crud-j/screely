import asyncio
import base64
import hmac
import time
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest
from fastapi import HTTPException

from modules.sponsorships import polar
from modules.sponsorships.polar import configured, order_result, signed


def test_sandbox_requires_all_bindings_and_never_runs_in_production() -> None:
    env = SimpleNamespace(
        SCREELY_ENV="staging",
        POLAR_SANDBOX_TOKEN="test",
        POLAR_SANDBOX_WEBHOOK_SECRET="test",
        POLAR_GOLD_PRODUCT="test",
        POLAR_SILVER_PRODUCT="test",
        POLAR_DIAMOND_PRODUCT="test",
    )
    assert configured(env)
    env.SCREELY_ENV = "production"
    assert not configured(env)
    env.SCREELY_ENV = "local-db"
    del env.POLAR_GOLD_PRODUCT
    assert not configured(env)


def test_standard_webhooks_rejects_stale_or_changed_payload() -> None:
    key = "test-only-secret-32-characters-long"
    body = b'{"type":"order.paid"}'
    for delta in (0, -310, 310):
        stamp = str(int(time.time()) + delta)
        digest = hmac.digest(key.encode(), f"event.{stamp}.".encode() + body, "sha256")
        signature = "v1," + base64.b64encode(digest).decode()
        assert signed(key, "event", stamp, "v1,bad " + signature, body) == (delta == 0)
        assert not signed(key, "other", stamp, signature, body)
        assert not signed(key, "event", stamp, signature, body + b" ")
        assert not signed(key, "event", "nan", signature, body)


def test_order_requires_exact_quote_checkout_environment_and_full_refund() -> None:
    item = {
        "attempt": uuid4(),
        "checkout": uuid4(),
        "product": uuid4(),
        "environment": "staging",
        "cents": 1900,
    }
    order = {
        "checkout_id": str(item["checkout"]),
        "product_id": str(item["product"]),
        "metadata": {"attempt": str(item["attempt"]), "environment": "staging"},
        "status": "paid",
        "paid": True,
        "net_amount": 1900,
        "tax_amount": 0,
        "total_amount": 1900,
        "refunded_tax_amount": 0,
        "discount_amount": 0,
        "currency": "usd",
        "refunded_amount": 0,
    }
    assert order_result(order, item) == "PAID"
    for key, wrong in [
        ("paid", False),
        ("product_id", str(uuid4())),
        ("checkout_id", None),
        ("metadata", {"attempt": str(item["attempt"]), "environment": "local-db"}),
        ("net_amount", 4900),
        ("tax_amount", -1),
        ("total_amount", 1901),
        ("refunded_tax_amount", 1),
        ("currency", "eur"),
        ("discount_amount", 1),
        ("status", "pending"),
        ("refunded_amount", 100),
        ("subscription_id", "subscription"),
    ]:
        with pytest.raises(HTTPException):
            order_result({**order, key: wrong}, item)
    assert (
        order_result({**order, "status": "refunded", "refunded_amount": 1900}, item) == "REFUNDED"
    )


@pytest.mark.parametrize(
    ("behavior", "net", "tax"), [("inclusive", 1696, 204), ("exclusive", 1900, 228)]
)
def test_taxed_checkout_and_full_refund(
    monkeypatch: pytest.MonkeyPatch, behavior: str, net: int, tax: int
) -> None:
    item = dict(
        attempt=uuid4(),
        checkout=uuid4(),
        product=uuid4(),
        environment="staging",
        cents=1900,
        provider_order=uuid4(),
        refund_reason="Test",
        refunded_at=None,
    )
    amounts = dict(
        net_amount=net,
        tax_amount=tax,
        total_amount=net + tax,
        currency="usd",
        product_id=str(item["product"]),
    )
    session = dict(**amounts, id=str(item["checkout"]), amount=1900, tax_behavior=behavior)
    order = dict(
        **amounts,
        id=str(item["provider_order"]),
        checkout_id=session["id"],
        created_at="2026-12-13T00:00:00Z",
        status="paid",
        paid=True,
        metadata={"attempt": str(item["attempt"]), "environment": "staging"},
        discount_amount=0,
        refunded_amount=0,
        refunded_tax_amount=0,
        refundable_amount=net,
        refundable_tax_amount=tax,
    )
    env = object()
    calls = AsyncMock(side_effect=[{"items": [order]}, session, {}])
    db = MagicMock()
    db.return_value.__aenter__.return_value = MagicMock()
    monkeypatch.setattr(polar, "jobs", db)
    monkeypatch.setattr(polar, "provider", calls)
    asyncio.run(polar.sync_item(env, item))
    calls.assert_awaited_with(
        env, "refunds/", {"order_id": order["id"], "reason": "customer_request", "amount": net}
    )
    refund = {**order, "status": "refunded", "refunded_amount": net, "refunded_tax_amount": tax}
    assert order_result(refund, item) == "REFUNDED"
    for wrong in ({"refunded_amount": net - 1}, {"refunded_tax_amount": 0}):
        with pytest.raises(HTTPException):
            order_result({**refund, **wrong}, item)
    session["tax_behavior"] = "exclusive" if behavior == "inclusive" else "inclusive"
    monkeypatch.setattr(polar, "provider", AsyncMock(return_value=session))
    with pytest.raises(HTTPException, match="Taxed order"):
        asyncio.run(polar.resolve(env, item, "wrong-tax", order))
    db.assert_called_once()
