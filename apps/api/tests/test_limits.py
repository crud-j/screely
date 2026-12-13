import asyncio
from collections.abc import Generator
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request

from dependencies import limits


@pytest.fixture(autouse=True)
def clear_local_windows() -> Generator[None]:
    limits._WINDOWS.clear()
    yield
    limits._WINDOWS.clear()


def test_write_budget_uses_authenticated_actor(monkeypatch: pytest.MonkeyPatch) -> None:
    limiter = AsyncMock(return_value=False)
    monkeypatch.setattr(limits, "allowed", limiter)
    env = SimpleNamespace(SENSITIVE_WRITES=object())
    request = Request({"type": "http", "env": env})
    actor = uuid4()
    with pytest.raises(HTTPException) as error:
        asyncio.run(limits.limit_write(request, actor))
    limiter.assert_awaited_once_with(env.SENSITIVE_WRITES, str(actor))
    assert error.value.status_code == 429
    assert error.value.headers and error.value.headers["Retry-After"] == "60"


def test_missing_write_binding_fails_closed() -> None:
    with pytest.raises(HTTPException) as error:
        asyncio.run(limits.limit_write(Request({"type": "http"}), uuid4()))
    assert error.value.status_code == 503


def test_catalog_budget_separates_reads_and_events(monkeypatch: pytest.MonkeyPatch) -> None:
    limiter = AsyncMock(return_value=True)
    monkeypatch.setattr(limits, "allowed", limiter)
    env = SimpleNamespace(SPONSORED_TRAFFIC=object(), SIMULATOR_KEY="test")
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
    assert first.args[0] is env.SPONSORED_TRAFFIC
    assert "192.0.2.1" not in first.args[1]


def test_local_guard_enforces_burst_limit_even_when_cloudflare_allows(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    limiter = AsyncMock(return_value=True)
    monkeypatch.setattr(limits, "allowed", limiter)
    actor = uuid4()
    binding = object()

    for _ in range(30):
        asyncio.run(limits.enforce(binding, str(actor), namespace="writes", limit=30))
    with pytest.raises(HTTPException) as error:
        asyncio.run(limits.enforce(binding, str(actor), namespace="writes", limit=30))

    assert error.value.status_code == 429
    assert limiter.await_count == 30


def test_local_guard_has_separate_namespaces_and_expires() -> None:
    assert limits._local_allowed("catalog", "same", 1, now=10)
    assert limits._local_allowed("writes", "same", 1, now=10)
    assert not limits._local_allowed("catalog", "same", 1, now=11)
    assert limits._local_allowed("catalog", "same", 1, now=70)


def test_local_guard_caps_tracked_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(limits, "_MAX_LOCAL_KEYS", 2)
    assert limits._local_allowed("catalog", "first", 1, now=10)
    assert limits._local_allowed("catalog", "second", 1, now=10)
    assert not limits._local_allowed("catalog", "third", 1, now=11)
    assert limits._local_allowed("catalog", "third", 1, now=70)
