import logging
import re
from collections.abc import AsyncIterator
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.engine import Connection
from sqlalchemy.exc import SQLAlchemyError

from database.hyperdrive import database_available, database_lock
from modules.catalog.apps import AppDetail, AppPage, catalog_connection, find_app, list_apps

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/apps", tags=["apps"])
no_store = {"Cache-Control": "no-store"}
slug_pattern = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


async def open_catalog(request: Request) -> AsyncIterator[Connection]:
    binding = getattr(request.scope.get("env"), "HYPERDRIVE", None)
    unavailable = HTTPException(503, "Catalog unavailable.", headers=no_store)
    if binding is None or not await database_available():
        raise unavailable

    try:
        async with database_lock:
            with catalog_connection(binding) as connection:
                yield connection
    except (SQLAlchemyError, OSError, ValueError) as error:
        logger.warning("Catalog database request failed (%s)", type(error).__name__)
        raise unavailable from error


@router.get("", response_model=AppPage)
async def read_apps(
    response: Response,
    connection: Annotated[Connection, Depends(open_catalog, scope="function")],
    q: Annotated[str, Query(max_length=120)] = "",
    category: Annotated[str, Query(max_length=80)] = "",
    tag: Annotated[str, Query(max_length=80)] = "",
    platform: Annotated[str, Query(max_length=80)] = "",
    sort: Literal["name", "recent", "popular"] = "name",
    page: Annotated[int, Query(ge=1, le=100000)] = 1,
) -> AppPage:
    response.headers.update(no_store)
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
