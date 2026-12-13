import logging
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated, Any, Literal, LiteralString

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import text
from sqlalchemy.engine import Connection
from sqlalchemy.exc import SQLAlchemyError

from database.hyperdrive import catalog_query, transaction
from modules.catalog.apps import PAGE_SIZE, AppDetail, AppPage, AppSummary, find_app, list_apps

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/apps", tags=["apps"])
no_store = {"Cache-Control": "no-store"}
slug_pattern = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


async def open_catalog(request: Request) -> AsyncIterator[Connection]:
    binding = getattr(request.scope.get("env"), "HYPERDRIVE", None)
    unavailable = HTTPException(503, "Catalog unavailable.", headers=no_store)
    if binding is None:
        raise unavailable

    try:
        async with transaction(binding) as connection:
            connection.execute(text("SET LOCAL ROLE screely_catalog_reader"))
            yield connection
    except (SQLAlchemyError, OSError, ValueError) as error:
        logger.warning("Catalog database request failed (%s)", type(error).__name__)
        raise unavailable from error


async def public_read(request: Request, statement: LiteralString) -> list[dict[str, Any]]:
    binding = getattr(request.scope.get("env"), "HYPERDRIVE", None)
    if binding is not None:
        try:
            return await catalog_query(binding, statement)
        except (OSError, ValueError):
            logger.warning("Catalog read unavailable")
    raise HTTPException(503, "Catalog unavailable.", headers=no_store)


@router.get("", response_model=AppPage)
async def read_apps(
    response: Response,
    request: Request,
    q: Annotated[str, Query(max_length=120)] = "",
    category: Annotated[str, Query(max_length=80)] = "",
    tag: Annotated[str, Query(max_length=80)] = "",
    platform: Annotated[str, Query(max_length=80)] = "",
    sort: Literal["name", "recent", "popular"] = "name",
    page: Annotated[int, Query(ge=1, le=100000)] = 1,
) -> AppPage:
    response.headers.update(no_store)
    if page == 1 and sort == "name" and not (q or category or tag or platform):
        items = await public_read(
            request,
            """
            SELECT slug,name,summary,categories,tags,platforms,cover
            FROM discovery.catalog ORDER BY lower(name),slug LIMIT 21
        """,
        )
        return AppPage(
            items=[AppSummary.model_validate(item) for item in items[:PAGE_SIZE]],
            page=page,
            has_more=len(items) > PAGE_SIZE,
        )
    async with asynccontextmanager(open_catalog)(request) as connection:
        return list_apps(connection, page, q, category, tag, platform, sort)


async def app_slug(slug: str) -> str:
    if len(slug) > 80 or slug_pattern.fullmatch(slug) is None:
        raise HTTPException(404, "App not found.", headers=no_store)
    return slug


@router.get("/{slug}", response_model=AppDetail)
async def read_app(
    response: Response,
    slug: Annotated[str, Depends(app_slug)],
    connection: Annotated[Connection, Depends(open_catalog, scope="function")],
) -> AppDetail:
    result = find_app(connection, slug)
    if result is None:
        raise HTTPException(404, "App not found.", headers=no_store)
    response.headers.update(no_store)
    return result
