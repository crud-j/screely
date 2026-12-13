import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from time import time
from types import SimpleNamespace
from typing import Any
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request

from modules.discovery.routes import Row
from modules.sponsorships import rotation
from modules.sponsorships.rotation import Display, decode, draw


@pytest.mark.parametrize("size", [0, 1, 2, 3, 9])
def test_unique_draw(size: int) -> None:
    pool: list[Row] = [{"slug": i, "weight": 1} for i in range(size)]
    assert [c["slug"] for c in draw(pool, lambda _: 0)] == list(range(min(size, 3)))


def test_weighted_positions() -> None:
    pool: list[Row] = [{"slug": w, "weight": w} for w in [1, 2, 4]]
    for ticket, winner in enumerate([1, 2, 2, 4, 4, 4, 4]):

        def pick(total: int, first: int = ticket) -> int:
            return first if total == 7 else total - 1

        results = draw(pool, pick)
        assert results[0]["slug"] == winner
        assert results[1]["slug"] == max({1, 2, 4} - {winner})


def test_token_binding() -> None:
    ref = Display(did=uuid4(), pid=uuid4(), vid=uuid4(), pos=1, exp=int(time()) + 600, env="ci")
    assert decode(ref.sign("key"), "key", "ci") == ref
    for token in [ref.sign("other"), ref.model_copy(update={"exp": 0}).sign("key"), "bad"]:
        with pytest.raises(HTTPException):
            decode(token, "key", "ci")


def test_bad_event_reference_does_not_open_hyperdrive(monkeypatch: pytest.MonkeyPatch) -> None:
    @asynccontextmanager
    async def no_database(request: Request) -> AsyncIterator[Any]:
        raise AssertionError("invalid references must not open Hyperdrive")
        yield request

    monkeypatch.setattr(rotation, "open_catalog", no_database)
    request = Request({"type": "http"})
    request.scope["env"] = SimpleNamespace(SIMULATOR_KEY="isolated-test-key")
    event = rotation.Event(reference="bad", kind="click")
    with pytest.raises(HTTPException) as error:
        asyncio.run(rotation.measure(request, event, "staging"))
    assert error.value.status_code == 422
