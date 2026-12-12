from collections.abc import Iterator
from contextlib import contextmanager

from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.engine import Connection

from database.hyperdrive import HyperdriveBinding, database_engine

PAGE_SIZE = 20


class AppSummary(BaseModel):
    slug: str
    name: str
    summary: str


class AppDetail(AppSummary):
    description: str
    developer_slug: str | None = None


class AppPage(BaseModel):
    items: list[AppSummary]
    page: int
    has_more: bool


@contextmanager
def catalog_connection(binding: HyperdriveBinding) -> Iterator[Connection]:
    engine = database_engine(binding)
    try:
        with engine.begin() as connection:
            connection.execute(text("SET LOCAL ROLE screely_catalog_reader"))
            yield connection
    finally:
        engine.dispose()


def list_apps(connection: Connection, page: int) -> AppPage:
    rows = (
        connection.execute(
            text("""
                SELECT slug, name, summary
                FROM public.apps
                WHERE status = 'PUBLISHED'
                ORDER BY slug
                LIMIT :limit OFFSET :offset
            """),
            {"limit": PAGE_SIZE + 1, "offset": (page - 1) * PAGE_SIZE},
        )
        .mappings()
        .all()
    )
    return AppPage(
        items=[AppSummary.model_validate(dict(row)) for row in rows[:PAGE_SIZE]],
        page=page,
        has_more=len(rows) > PAGE_SIZE,
    )


def find_app(connection: Connection, slug: str) -> AppDetail | None:
    row = (
        connection.execute(
            text("""
                SELECT slug, name, summary, description, developer_slug
                FROM public.apps
                WHERE status = 'PUBLISHED' AND slug = :slug
            """),
            {"slug": slug},
        )
        .mappings()
        .one_or_none()
    )
    return AppDetail.model_validate(dict(row)) if row is not None else None
