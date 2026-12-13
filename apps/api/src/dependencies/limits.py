"""Bound interactive sponsorship requests before opening a database connection."""

import hmac
from collections import OrderedDict
from time import monotonic
from typing import Any

from fastapi import Depends, HTTPException, Request

from modules.developers.access import Actor

_WINDOW_SECONDS = 60.0
_MAX_LOCAL_KEYS = 4096
# Cloudflare's global counters are approximate and update asynchronously. This
# bounded per-isolate window enforces a hard burst ceiling before DB access.
_WINDOWS: OrderedDict[str, tuple[float, int]] = OrderedDict()


async def allowed(binding: Any, key: str) -> bool:
    from js import Object  # type: ignore[import-not-found]  # Provided by workerd.
    from pyodide.ffi import to_js

    result = await binding.limit(to_js({"key": key}, dict_converter=Object.fromEntries))
    return bool(result.success)


def _local_allowed(namespace: str, key: str, limit: int, now: float | None = None) -> bool:
    current = monotonic() if now is None else now
    window_key = f"{namespace}:{key}"
    existing = _WINDOWS.get(window_key)

    if existing is None or current - existing[0] >= _WINDOW_SECONDS:
        if len(_WINDOWS) >= _MAX_LOCAL_KEYS:
            expired = [
                item_key
                for item_key, (started, _) in _WINDOWS.items()
                if current - started >= _WINDOW_SECONDS
            ]
            for item_key in expired:
                del _WINDOWS[item_key]
        if len(_WINDOWS) >= _MAX_LOCAL_KEYS:
            return False
        _WINDOWS[window_key] = (current, 1)
        return True

    started, count = existing
    if count >= limit:
        _WINDOWS.move_to_end(window_key)
        return False
    _WINDOWS[window_key] = (started, count + 1)
    _WINDOWS.move_to_end(window_key)
    return True


async def enforce(binding: Any, key: str, *, namespace: str, limit: int) -> None:
    headers = {"Cache-Control": "private, no-store", "Retry-After": "60"}
    if binding is None:
        raise HTTPException(503, "Request limit unavailable.", headers=headers)
    if not _local_allowed(namespace, key, limit):
        raise HTTPException(429, "Too many requests.", headers=headers)
    if not await allowed(binding, key):
        raise HTTPException(429, "Too many requests.", headers=headers)


async def limit_write(request: Request, actor: Actor) -> None:
    # Share the budget across all private mutations, including new claims and retries.
    binding = getattr(request.scope.get("env"), "SENSITIVE_WRITES", None)
    await enforce(binding, str(actor), namespace="writes", limit=30)


async def limit_catalog(request: Request) -> None:
    env = request.scope["env"]
    # Anonymous traffic can share a proxy. Use separate read and event budgets
    # and never send a raw visitor address to the counter.
    source = request.headers.get("cf-connecting-ip", "local")
    digest = hmac.digest(env.SIMULATOR_KEY.encode(), b"catalog:" + source.encode(), "sha256")
    await enforce(
        getattr(env, "SPONSORED_TRAFFIC", None),
        request.method + ":" + digest.hex(),
        namespace="catalog",
        limit=120,
    )


write_limit = Depends(limit_write)
