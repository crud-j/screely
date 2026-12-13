"""Bound interactive sponsorship requests before opening a database connection."""

import hmac
from typing import Any

from fastapi import Depends, HTTPException, Request

from modules.developers.access import Actor


async def allowed(binding: Any, key: str) -> bool:
    stub = binding.get(binding.idFromName(key))
    return bool(await stub.admit(30 if key.startswith("write:") else 120))


async def enforce(binding: Any, key: str) -> None:
    headers = {"Cache-Control": "private, no-store", "Retry-After": "60"}
    try:
        admitted = binding is not None and await allowed(binding, key)
    except Exception as error:
        raise HTTPException(503, "Request limit unavailable.", headers=headers) from error
    if binding is None:
        raise HTTPException(503, "Request limit unavailable.", headers=headers)
    if not admitted:
        raise HTTPException(429, "Too many requests.", headers=headers)


async def limit_write(request: Request, actor: Actor) -> None:
    # Share the budget across all private mutations, including new claims and retries.
    binding = getattr(request.scope.get("env"), "REQUEST_LIMITS", None)
    await enforce(binding, "write:" + str(actor))


async def limit_catalog(request: Request) -> None:
    env = request.scope["env"]
    # Anonymous traffic can share a proxy. Use separate read and event budgets
    # and never send a raw visitor address to the counter.
    source = request.headers.get("cf-connecting-ip", "local")
    digest = hmac.digest(env.SIMULATOR_KEY.encode(), b"catalog:" + source.encode(), "sha256")
    await enforce(getattr(env, "REQUEST_LIMITS", None), request.method + ":" + digest.hex())


write_limit = Depends(limit_write)
