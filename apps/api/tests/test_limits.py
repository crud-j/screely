import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request

from dependencies import limits


def test_write_budget_uses_authenticated_actor(monkeypatch: pytest.MonkeyPatch) -> None:
    limiter = AsyncMock(return_value=False)
    monkeypatch.setattr(limits, "allowed", limiter)
    env = SimpleNamespace(REQUEST_LIMITS=object())
    request = Request({"type": "http", "env": env})
    actor = uuid4()
    with pytest.raises(HTTPException) as error:
        asyncio.run(limits.limit_write(request, actor))
    limiter.assert_awaited_once_with(env.REQUEST_LIMITS, "write:" + str(actor))
    assert error.value.status_code == 429
    assert error.value.headers and error.value.headers["Retry-After"] == "60"


def test_missing_write_binding_fails_closed() -> None:
    with pytest.raises(HTTPException) as error:
        asyncio.run(limits.limit_write(Request({"type": "http"}), uuid4()))
    assert error.value.status_code == 503


def test_catalog_budget_separates_reads_and_events(monkeypatch: pytest.MonkeyPatch) -> None:
    limiter = AsyncMock(return_value=True)
    monkeypatch.setattr(limits, "allowed", limiter)
    env = SimpleNamespace(REQUEST_LIMITS=object(), SIMULATOR_KEY="test")
    for method in ("GET", "POST", "GET"):
        request = Request(
            {
                "type": "http",
                "env": env,
                "method": method,
                "headers": [(b"cf-connecting-ip", b"192.0.2.1")],
            }
        )
        asyncio.run(limits.limit_catalog(request))
    first, event, repeat = limiter.await_args_list
    assert first == repeat and first != event
    assert first.args[0] is env.REQUEST_LIMITS
    assert "192.0.2.1" not in first.args[1]


def test_shared_limiter_failure_is_private(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(limits, "allowed", AsyncMock(side_effect=RuntimeError("unavailable")))
    with pytest.raises(HTTPException) as error:
        asyncio.run(limits.enforce(object(), "write:example"))
    assert error.value.status_code == 503
    assert error.value.headers and "no-store" in error.value.headers["Cache-Control"]
