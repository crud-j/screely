import asyncio
from collections import deque
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from contextvars import ContextVar
from typing import Any, Protocol

from pg8000 import dbapi  # type: ignore[import-untyped]
from sqlalchemy import Connection, create_engine
from sqlalchemy.pool import NullPool


class HyperdriveBinding(Protocol):
    @property
    def host(self) -> str: ...
    @property
    def port(self) -> str | int: ...
    @property
    def user(self) -> str: ...
    @property
    def password(self) -> str: ...
    @property
    def database(self) -> str: ...


_binding: ContextVar[HyperdriveBinding] = ContextVar("hyperdrive")
_queue: deque[object] = deque()


def _connect() -> Any:
    binding = _binding.get()
    return dbapi.connect(
        user=binding.user,
        password=binding.password,
        host=binding.host,
        port=int(binding.port),
        database=binding.database,
        ssl_context=False,  # Hyperdrive handles TLS to the origin.
        timeout=5,
    )


# Keep the dialect and compiled SQL across requests. Only Hyperdrive pools sockets.
_engine = create_engine(
    "postgresql+pg8000://",
    creator=_connect,
    module=dbapi,
    poolclass=NullPool,
    hide_parameters=True,
)


@asynccontextmanager
async def database_turn(timeout: float = 5.0) -> AsyncIterator[None]:
    # pg8000 must be serialized. Share only FIFO tokens, never a Future bound to
    # another workerd request. A cancelled waiter must not strand the next one.
    token = object()
    _queue.append(token)
    try:
        if _queue[0] is not token:
            async with asyncio.timeout(timeout):
                while _queue[0] is not token:
                    await asyncio.sleep(0.05 if _queue[1] is token else 0.15)
        yield
    finally:
        _queue.remove(token)


@asynccontextmanager
async def transaction(binding: HyperdriveBinding) -> AsyncIterator[Connection]:
    async with database_turn():
        token = _binding.set(binding)
        try:
            with _engine.begin() as connection:
                yield connection
        finally:
            _binding.reset(token)
