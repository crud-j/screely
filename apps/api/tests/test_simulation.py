from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException, Request

from modules.sponsorships.simulation import Callback, sandbox, signature, verify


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
