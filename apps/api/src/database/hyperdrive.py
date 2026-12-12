import asyncio
from typing import Protocol

from pg8000 import dbapi  # type: ignore[import-untyped]
from sqlalchemy import URL, Engine, create_engine, text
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


database_lock = asyncio.Lock()


def database_engine(binding: HyperdriveBinding) -> Engine:
    url = URL.create(
        "postgresql+pg8000",
        username=binding.user,
        password=binding.password,
        host=binding.host,
        port=int(binding.port),
        database=binding.database,
    )
    # Hyperdrive manages TLS to the origin and pools connections at the edge.
    return create_engine(
        url,
        module=dbapi,
        poolclass=NullPool,
        connect_args={"ssl_context": False, "timeout": 5},
        hide_parameters=True,
    )


def check_database(binding: HyperdriveBinding) -> bool:
    engine = database_engine(binding)
    try:
        with engine.connect() as connection:
            return connection.execute(text("SELECT 1")).scalar_one() == 1
    finally:
        engine.dispose()
