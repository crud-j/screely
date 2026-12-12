import os
import ssl

from alembic import context
from sqlalchemy import MetaData, create_engine, make_url
from sqlalchemy.pool import NullPool

metadata = MetaData()


def run_migrations() -> None:
    if context.is_offline_mode():
        context.configure(dialect_name="postgresql", target_metadata=metadata)
        with context.begin_transaction():
            context.run_migrations()
        return

    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise RuntimeError("Set DATABASE_URL to the direct PostgreSQL connection for migrations.")

    url = make_url(database_url)
    if url.drivername not in {"postgres", "postgresql", "postgresql+pg8000"}:
        raise ValueError("DATABASE_URL must use PostgreSQL.")

    ssl_mode = url.query.get("sslmode", "verify-full")
    if ssl_mode not in {"verify-full", "disable"}:
        raise ValueError("DATABASE_URL must use sslmode=verify-full or sslmode=disable.")

    ssl_context = ssl.create_default_context() if ssl_mode == "verify-full" else False
    engine = create_engine(
        url.set(drivername="postgresql+pg8000").difference_update_query(["sslmode"]),
        connect_args={"ssl_context": ssl_context, "timeout": 10},
        poolclass=NullPool,
        hide_parameters=True,
    )
    try:
        with engine.connect() as connection:
            context.configure(connection=connection, target_metadata=metadata)
            with context.begin_transaction():
                context.run_migrations()
    finally:
        engine.dispose()


run_migrations()
