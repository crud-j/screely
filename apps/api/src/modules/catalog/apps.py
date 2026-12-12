from collections.abc import Iterator
from contextlib import contextmanager
from uuid import UUID

from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.engine import Connection

from database.hyperdrive import HyperdriveBinding, database_engine

PAGE_SIZE = 20


class AppSummary(BaseModel):
    slug: str
    name: str
    summary: str
    categories: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    platforms: list[str] = Field(default_factory=list)
    cover: UUID | None = None


class Screenshot(BaseModel):
    id: UUID
    alt: str
    description: str
    source: str
    platform: str
    device: str
    width: int
    height: int
    position: int
    is_primary: bool


class AppDetail(AppSummary):
    description: str
    developer_slug: str | None = None
    screenshots: list[Screenshot] = Field(default_factory=list)
    related: list[AppSummary] = Field(default_factory=list)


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


def list_apps(
    connection: Connection,
    page: int,
    q: str = "",
    category: str = "",
    tag: str = "",
    platform: str = "",
    sort: str = "name",
) -> AppPage:
    rows = (
        connection.execute(
            text("""
                SELECT slug,name,summary,categories,tags,platforms,cover
                FROM discovery.catalog
                WHERE (:category='' OR :category=ANY(categories))
                  AND (:tag='' OR :tag=ANY(tags))
                  AND (:platform='' OR :platform=ANY(platforms))
                  AND (:q='' OR strpos(lower(concat_ws(' ',name,summary,description,
                    developer_slug,array_to_string(categories,' '),array_to_string(tags,' '),
                    array_to_string(platforms,' '))),lower(:q))>0)
                ORDER BY CASE WHEN :sort='popular' THEN popularity END DESC,
                    CASE WHEN :sort='recent' THEN published_at END DESC NULLS LAST,
                    lower(name),slug
                LIMIT :limit OFFSET :offset
            """),
            {
                "category": category,
                "tag": tag,
                "platform": platform,
                "q": q.strip(),
                "sort": sort,
                "limit": PAGE_SIZE + 1,
                "offset": (page - 1) * PAGE_SIZE,
            },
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
                SELECT slug,name,summary,description,developer_slug,categories,tags,platforms,cover
                FROM discovery.catalog WHERE slug=:slug
            """),
            {"slug": slug},
        )
        .mappings()
        .one_or_none()
    )
    if row is None:
        return None
    images = connection.execute(
        text("""
        SELECT * FROM discovery.gallery WHERE app=:slug
        ORDER BY is_primary DESC,position,id
    """),
        {"slug": slug},
    ).mappings()
    related = connection.execute(
        text("""
        SELECT b.slug,b.name,b.summary,b.categories,b.tags,b.platforms,b.cover
        FROM discovery.catalog a JOIN discovery.catalog b ON a.slug<>b.slug
        AND (a.categories && b.categories OR a.tags && b.tags OR a.developer_slug=b.developer_slug)
        WHERE a.slug=:slug ORDER BY b.name,b.slug LIMIT 4
    """),
        {"slug": slug},
    ).mappings()
    return AppDetail.model_validate(
        {**row, "screenshots": [dict(x) for x in images], "related": [dict(x) for x in related]}
    )
