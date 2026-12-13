import asyncio
import sys
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request
from httpx import ASGITransport, AsyncClient

from main import app
from modules.sponsorships import notices
from modules.sponsorships.simulation import Callback, checkout_enabled, sandbox, signature, verify


@pytest.mark.parametrize("mode", ["local-db", "ci", "staging", "production", "unknown"])
def test_checkout_switch_and_legacy_routes(mode: str, monkeypatch: pytest.MonkeyPatch) -> None:
    permitted = mode in ("local-db", "ci", "staging")
    bindings = SimpleNamespace(
        SCREELY_ENV=mode,
        SIMULATOR_KEY="fixture" * 6,
        POLAR_SANDBOX_TOKEN="unused",
        POLAR_SANDBOX_WEBHOOK_SECRET="unused" * 6,
        POLAR_SILVER_PRODUCT=str(uuid4()),
        POLAR_GOLD_PRODUCT=str(uuid4()),
        POLAR_DIAMOND_PRODUCT=str(uuid4()),
    )
    fetch = AsyncMock(side_effect=AssertionError("Unexpected provider request"))
    monkeypatch.setitem(sys.modules, "workers", SimpleNamespace(fetch=fetch))

    async def bound_app(scope: Any, receive: Any, send: Any) -> None:
        await app({**scope, "env": bindings}, receive, send)

    async def check() -> None:
        path = f"/api/v1/placements/{uuid4()}"
        body = {"key": str(uuid4())}
        async with AsyncClient(transport=ASGITransport(app=bound_app), base_url="http://test") as c:
            request = Request({"type": "http", "env": bindings})
            assert not checkout_enabled(request)
            for flag in ("false", "1", "TRUE", "true"):
                bindings.SIMULATED_CHECKOUT_ENABLED = flag
                allowed = permitted and flag == "true"
                assert checkout_enabled(request) == allowed
                # No client field or leftover credential can start or resume a hosted session.
                result = await c.post(path + "/polar", json=body)
                assert result.status_code == 404
                result = await c.post(path + "/checkout?SIMULATED_CHECKOUT_ENABLED=true", json=body)
                assert result.status_code == (401 if allowed else 404)
            bindings.SIMULATED_CHECKOUT_ENABLED = "false"
            assert (await c.get("/api/v1/subscriptions")).status_code == (401 if permitted else 404)
            order = await c.get(f"/api/v1/orders/{uuid4()}")
            assert order.status_code == (401 if permitted else 404)
            result = await c.post("/api/v1/webhooks/payments/polar", content=b"{}")
            assert result.status_code == (403 if permitted else 404)
            result = await c.post("/api/v1/webhooks/payments/simulated", content=b"{}")
            assert result.status_code == (403 if permitted else 404)
            bindings.SIMULATED_CHECKOUT_ENABLED = "true"
            bindings.SIMULATOR_KEY = "short"
            assert not checkout_enabled(request)
            assert (await c.post(path + "/checkout", json=body)).status_code == 404

    asyncio.run(check())
    fetch.assert_not_called()


def test_schedule_while_checkout_paused(monkeypatch: pytest.MonkeyPatch) -> None:
    import importlib
    import json

    fetch = AsyncMock(side_effect=AssertionError("Unexpected provider request"))
    monkeypatch.setitem(
        sys.modules,
        "workers",
        SimpleNamespace(fetch=fetch, Response=object, WorkerEntrypoint=object, asgi=object()),
    )
    worker = importlib.import_module("worker")
    jobs = MagicMock()
    db = MagicMock()
    jobs.return_value.__aenter__.return_value = db
    nid = uuid4()
    db.scalars.return_value.all.return_value = [nid]
    monkeypatch.setattr(notices, "jobs", jobs)
    instance = worker.Default()
    instance.env = SimpleNamespace(NOTICES=SimpleNamespace(send=AsyncMock()))
    config = dict(
        SCREELY_ENV="local-db",
        SIMULATOR_KEY="test" * 10,
        SIMULATED_CHECKOUT_ENABLED="false",
        POLAR_SANDBOX_TOKEN="unused",
        POLAR_SANDBOX_WEBHOOK_SECRET="unused" * 6,
        POLAR_SILVER_PRODUCT="dummy",
        POLAR_GOLD_PRODUCT="dummy",
        POLAR_DIAMOND_PRODUCT="dummy",
    )
    asyncio.run(instance.run_jobs(json.dumps(config)))
    jobs.assert_called_once()
    assert str(db.scalars.call_args.args[0]) == "SELECT sponsorship.tick(:env)"
    instance.env.NOTICES.send.assert_awaited_once_with(str(nid))
    assert asyncio.run(notices.send_test(instance._bindings(json.dumps(config)), nid, {})) == (
        "capture-" + str(nid)
    )
    fetch.assert_not_called()


def test_isolated_callback() -> None:
    key = "test" * 10
    event = Callback(
        provider="simulated",
        env="ci",
        event=uuid4(),
        tid=uuid4(),
        ref=uuid4(),
        cost=4900,
        cur="USD",
        decision="PAID",
    )
    raw = event.model_dump_json().encode()
    signed = signature(key, raw)
    assert verify(key, "ci", raw, signed) == event
    for bad, env in [(raw + b" ", "ci"), (raw, "staging")]:
        with pytest.raises(HTTPException):
            verify(key, env, bad, signed)
    for mode, secret in [("production", key), ("staging", ""), ("", "")]:
        request = Request(
            {"type": "http", "env": SimpleNamespace(SCREELY_ENV=mode, SIMULATOR_KEY=secret)}
        )
        with pytest.raises(HTTPException):
            sandbox(request)
