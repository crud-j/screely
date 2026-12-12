from typing import Annotated, Any, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.engine import Connection
from sqlalchemy.exc import IntegrityError

from modules.catalog.routes import open_catalog
from modules.developers.access import Database, SlugInput, require_role

router = APIRouter(prefix="/api/v1", tags=["discovery"])
Catalog = Annotated[Connection, Depends(open_catalog, scope="function")]
Row = dict[str, Any]


def rows(db: Connection, sql: str, **params: object) -> list[Row]:
    return [dict(r) for r in db.execute(text(sql), params).mappings()]


def changed(value: object) -> Row:
    if not value:
        raise HTTPException(404, "Item unavailable.")
    return {"ok": True}


class Term(SlugInput):
    kind: Literal["category", "tag", "platform"]
    name: str = Field(min_length=1, max_length=80)


@router.get("/terms")
async def terms(db: Catalog, response: Response) -> list[Row]:
    response.headers["Cache-Control"] = "no-store"
    return rows(db, "SELECT kind,slug,name FROM discovery.terms ORDER BY kind,name")


@router.post("/terms")
async def manage(db: Database, item: Term) -> Row:
    require_role(db, "moderator")
    db.execute(
        text("""
        INSERT INTO discovery.terms(kind,slug,name) VALUES (:kind,:slug,:name)
        ON CONFLICT (kind,slug) DO UPDATE SET name=excluded.name
    """),
        item.model_dump(),
    )
    return {"ok": True}


@router.get("/publication")
async def approvals(db: Database) -> list[Row]:
    require_role(db, "moderator")
    return rows(
        db,
        """SELECT slug,name,summary,description FROM discovery.reviewable
        WHERE status='APPROVED' ORDER BY name,slug""",
    )


@router.post("/publication")
async def publish(db: Database, app: SlugInput) -> Row:
    require_role(db, "moderator")
    return changed(db.scalar(text("SELECT discovery.publish(:slug)"), app.model_dump()))


class Membership(SlugInput):
    save: bool = True
    position: int = Field(default=1, ge=1, le=9999)


@router.post("/favorites")
async def favorite(db: Database, item: Membership) -> Row:
    if item.save:
        return changed(
            db.scalar(
                text("""
            INSERT INTO discovery.user_favorites(app)
            SELECT slug FROM discovery.catalog WHERE slug=:slug
            ON CONFLICT (owner_id,app) DO NOTHING RETURNING 1
        """),
                {"slug": item.slug},
            )
            or db.scalar(
                text("""
            SELECT 1 FROM discovery.user_favorites WHERE app=:slug
        """),
                {"slug": item.slug},
            )
        )
    db.execute(text("DELETE FROM discovery.user_favorites WHERE app=:slug"), {"slug": item.slug})
    return {"ok": True}


class Collection(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)
    shared: bool = False
    curated: bool = False


@router.post("/collections")
async def create(db: Database, item: Collection) -> Row:
    if item.curated:
        require_role(db, "moderator")
    return {
        "id": db.scalar(
            text("""
        INSERT INTO discovery.collections(name,description,shared,curated)
        VALUES (:name,:description,:shared,:curated) RETURNING id
    """),
            item.model_dump(),
        )
    }


@router.post("/collections/{collection}")
async def edit(db: Database, collection: UUID, item: Collection) -> Row:
    if item.curated:
        require_role(db, "moderator")
    return changed(
        db.scalar(
            text("""
        UPDATE discovery.collections SET name=:name,description=:description,
        shared=:shared,curated=:curated WHERE id=:id RETURNING id
    """),
            {"id": collection, **item.model_dump()},
        )
    )


@router.post("/collections/{collection}/delete")
async def remove(db: Database, collection: UUID) -> Row:
    return changed(
        db.scalar(
            text("DELETE FROM discovery.collections WHERE id=:id RETURNING id"), {"id": collection}
        )
    )


@router.post("/collections/{collection}/apps")
async def membership(db: Database, collection: UUID, item: Membership) -> Row:
    params = {"id": collection, **item.model_dump()}
    if not item.save:
        return changed(
            db.scalar(
                text("""
            DELETE FROM discovery.collection_apps WHERE collection=:id AND app=:slug RETURNING 1
        """),
                params,
            )
        )
    try:
        return changed(
            db.scalar(
                text("""
            INSERT INTO discovery.collection_apps(collection,app,position)
            SELECT c.id,a.slug,:position FROM discovery.collections c CROSS JOIN discovery.catalog a
            WHERE c.id=:id AND a.slug=:slug
            ON CONFLICT(collection,app) DO UPDATE SET position=excluded.position RETURNING 1
        """),
                params,
            )
        )
    except IntegrityError as error:
        raise HTTPException(409, "Collection changed.") from error


@router.get("/library")
async def library(db: Database) -> Row:
    favorites = rows(
        db,
        """
        SELECT a.slug,a.name,a.summary FROM discovery.user_favorites f
        JOIN discovery.catalog a ON a.slug=f.app ORDER BY saved_at DESC,a.slug
    """,
    )
    collections = rows(
        db,
        """
        SELECT id,name,description,shared,curated FROM discovery.collections ORDER BY name,id
    """,
    )
    members = rows(
        db,
        """
        SELECT m.collection,m.position,a.slug,a.name,a.summary FROM discovery.collection_apps m
        JOIN discovery.catalog a ON a.slug=m.app ORDER BY m.position,a.slug
    """,
    )
    groups: dict[UUID, list[Row]] = {}
    for member in members:
        groups.setdefault(member.pop("collection"), []).append(member)
    for entry in collections:
        entry["apps"] = groups.get(entry["id"], [])
    return {
        "favorites": favorites,
        "collections": collections,
        "moderator": bool(db.scalar(text("SELECT 1 FROM workflow.roles WHERE role='moderator'"))),
    }


@router.get("/collections")
async def shared(db: Catalog, response: Response) -> list[Row]:
    response.headers["Cache-Control"] = "no-store"
    return rows(db, "SELECT * FROM discovery.shared ORDER BY curated DESC,name,id")


@router.get("/collections/{collection}")
async def detail(db: Catalog, response: Response, collection: UUID) -> Row:
    response.headers["Cache-Control"] = "no-store"
    entries = rows(db, "SELECT * FROM discovery.shared WHERE id=:id", id=collection)
    if not entries:
        raise HTTPException(404, "Collection unavailable.")
    return {
        **entries[0],
        "apps": rows(
            db,
            """
        SELECT a.slug,a.name,a.summary,m.position FROM discovery.shared_items m
        JOIN discovery.catalog a ON a.slug=m.app WHERE m.collection=:id ORDER BY m.position,a.slug
    """,
            id=collection,
        ),
    }


@router.get("/sitemap")
async def sitemap(db: Catalog, response: Response) -> list[str]:
    response.headers["Cache-Control"] = "no-store"
    return list(
        db.scalars(
            text("""
        SELECT '/apps/'||slug FROM discovery.catalog
        UNION SELECT '/developers/'||developer_slug FROM discovery.catalog
            WHERE developer_slug IS NOT NULL
        UNION SELECT '/collections/'||id FROM discovery.shared
        UNION SELECT '/categories/'||slug FROM discovery.terms WHERE kind='category'
        UNION SELECT '/tags/'||slug FROM discovery.terms WHERE kind='tag'
        ORDER BY 1
    """)
        )
    )
