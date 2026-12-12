import zlib
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import text

from integrations.storage.bucket import storage
from modules.catalog.routes import app_slug
from modules.developers.access import Database, require_role
from modules.discovery.routes import Catalog, Row, changed, rows
from modules.media.png import MAX_FILE, normalize

router = APIRouter(prefix="/api/v1/media", tags=["screenshots"])
Slug = Annotated[str, Depends(app_slug)]


@router.get("")
async def images(db: Database, slug: str = "", review: bool = False) -> list[Row]:
    require_role(db, "moderator" if review else "developer")
    return rows(
        db,
        """
        SELECT id,app,alt,description,source,platform,device,width,height,position,
               is_primary,visible,status FROM discovery.screenshots
        WHERE (:review AND status='PENDING' AND app IN (SELECT slug FROM discovery.reviewable))
        OR (NOT :review AND app=:slug AND app IN (SELECT slug FROM discovery.owned))
        ORDER BY app,is_primary DESC,position,id
    """,
        slug=slug,
        review=review,
    )


@router.post("/upload/{slug}", status_code=201)
async def upload(
    request: Request,
    db: Database,
    slug: Slug,
    alt: Annotated[str, Query(min_length=1, max_length=180)],
    source: Annotated[str, Query(min_length=1, max_length=200)],
    platform: Annotated[str, Query(min_length=1, max_length=80)],
    device: Annotated[str, Query(min_length=1, max_length=80)],
    description: Annotated[str, Query(max_length=500)] = "",
) -> Row:
    store = storage(request)
    if not db.scalar(text("SELECT 1 FROM discovery.owned WHERE slug=:slug"), {"slug": slug}):
        raise HTTPException(404, "Application unavailable.")
    if request.headers.get("content-type") != "image/png":
        raise HTTPException(415, "PNG required.")
    if not all(s.strip() for s in (alt, source, platform, device)):
        raise HTTPException(422, "Missing image information.")
    data = bytearray()
    async for part in request.stream():
        if len(data) + len(part) > MAX_FILE:
            raise HTTPException(413, "PNG exceeds 2 MiB.")
        data.extend(part)
    try:
        width, height, full, thumb = normalize(bytes(data))
    except (ValueError, zlib.error) as error:
        raise HTTPException(422, "Invalid or unsupported PNG.") from error
    image = uuid4()
    key = f"screenshots/{image}"
    db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:slug))"), {"slug": slug})
    count = int(
        db.scalar(
            text("SELECT count(*) FROM discovery.screenshots WHERE app=:slug"), {"slug": slug}
        )
        or 0
    )
    if count >= 12:
        raise HTTPException(409, "Remove an image before adding another.")
    db.execute(
        text("""
        INSERT INTO discovery.screenshots(id,app,storage_key,alt,description,source,
        platform,device,width,height,position)
        VALUES (:id,:app,:key,:alt,:description,:source,:platform,:device,:width,:height,:pos)
    """),
        dict(
            id=image,
            app=slug,
            key=key,
            alt=alt.strip(),
            description=description,
            source=source,
            platform=platform,
            device=device,
            width=width,
            height=height,
            pos=count + 1,
        ),
    )
    try:
        await store.put(key, full)
        await store.put(key + "/thumb", thumb)
    except Exception as error:
        try:
            await store.delete(key)
            await store.delete(key + "/thumb")
        except Exception:
            pass
        raise HTTPException(503, "Upload failed.") from error
    return {"id": image}


async def deliver(request: Request, key: str, thumb: bool) -> Response:
    try:
        data = await storage(request).get(key + ("/thumb" if thumb else ""))
    except Exception as error:
        raise HTTPException(503, "Storage unavailable.") from error
    if data is None:
        raise HTTPException(404, "Missing object.")
    return Response(
        data,
        media_type="image/png",
        headers={"X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store"},
    )


@router.get("/{image}")
async def public(request: Request, db: Catalog, image: UUID, thumb: bool = False) -> Response:
    changed(db.scalar(text("SELECT 1 FROM discovery.gallery WHERE id=:id"), {"id": image}))
    return await deliver(request, f"screenshots/{image}", thumb)


@router.get("/{image}/preview")
async def preview(request: Request, db: Database, image: UUID, thumb: bool = False) -> Response:
    key = db.scalar(
        text("SELECT storage_key FROM discovery.screenshots WHERE id=:id"), {"id": image}
    )
    changed(key)
    return await deliver(request, str(key), thumb)


@router.post("/{image}/{action}")
async def manage(
    request: Request,
    db: Database,
    image: UUID,
    action: Literal["approve", "reject", "primary", "show", "hide", "remove", "order"],
    position: Annotated[int, Query(ge=1, le=999)] = 1,
) -> Row:
    if action in ("approve", "reject"):
        require_role(db, "moderator")
        return changed(
            db.scalar(
                text("SELECT discovery.decide(:id,:decision)"),
                {"id": image, "decision": "APPROVED" if action == "approve" else "REJECTED"},
            )
        )
    params = {"id": image, "position": position, "visible": action == "show"}
    owned = rows(
        db,
        """SELECT app,storage_key FROM discovery.screenshots WHERE id=:id
        AND app IN (SELECT slug FROM discovery.owned)""",
        id=image,
    )
    if not owned:
        raise HTTPException(404, "Screenshot unavailable.")
    if action == "remove":
        db.execute(text("DELETE FROM discovery.screenshots WHERE id=:id"), params)
        store = storage(request)
        try:
            await store.delete(owned[0]["storage_key"])
            await store.delete(owned[0]["storage_key"] + "/thumb")
        except Exception as error:
            raise HTTPException(503, "Storage unavailable.") from error
        return {"ok": True}
    if action == "primary":
        db.execute(
            text("UPDATE discovery.screenshots SET is_primary=false WHERE app=:app"),
            {"app": owned[0]["app"]},
        )
    query = {
        "primary": "is_primary=true",
        "order": "position=:position",
        "show": "visible=:visible",
        "hide": "visible=:visible",
    }[action]
    return changed(
        db.scalar(
            text(f"UPDATE discovery.screenshots SET {query} WHERE id=:id RETURNING 1"), params
        )
    )
