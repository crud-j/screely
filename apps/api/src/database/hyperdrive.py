import asyncio
from collections import deque
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from typing import Any, LiteralString, Protocol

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
                    await asyncio.sleep(0.01 if _queue[1] is token else 0.04)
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


@dataclass(eq=False)
class _Read:
    statement: LiteralString
    result: list[dict[str, Any]] | None = None


# Only fixed public statements can join the same in-flight database read. Never
# share a Future, connection, credentials, actor data or a completed response.
_pending: dict[tuple[str, str, str, str], list[_Read]] = {}


async def catalog_query(
    binding: HyperdriveBinding, statement: LiteralString
) -> list[dict[str, Any]]:
    key = (binding.host, str(binding.port), binding.database, binding.user)
    pending = _pending.setdefault(key, [])
    read = _Read(statement)
    pending.append(read)
    try:
        async with database_turn():
            if read.result is None:
                token = _binding.set(binding)
                try:
                    connection = _connect()
                    try:
                        connection.autocommit = True
                        # Include arrivals during connection setup. The snapshot closes
                        # before execution so a later request never sees an earlier read.
                        batch = [r for r in pending if r.result is None]
                        statements = list(dict.fromkeys(r.statement for r in batch))
                        columns = ", ".join(
                            "(SELECT coalesce(json_agg(q), '[]'::json) FROM (" + s + ") q)"
                            for s in statements
                        )
                        cursor = connection.cursor()
                        cursor.execute("SET LOCAL ROLE screely_catalog_reader; SELECT " + columns)
                        results = dict(zip(statements, cursor.fetchone(), strict=True))
                        for item in batch:
                            item.result = results[item.statement]
                    finally:
                        connection.close()
                except dbapi.Error as error:
                    raise OSError("Catalog read failed") from error
                finally:
                    _binding.reset(token)
        if read.result is None:
            raise OSError("Missing database result")
        return read.result
    finally:
        pending.remove(read)
        if not pending:
            del _pending[key]
