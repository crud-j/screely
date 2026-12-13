import base64
import hmac
import time
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException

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
