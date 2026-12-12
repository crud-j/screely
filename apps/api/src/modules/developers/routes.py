from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import Field
from sqlalchemy import text
from sqlalchemy.engine import Connection

from modules.catalog.routes import app_slug, no_store, open_catalog
from modules.developers.access import Database, SlugInput, outcome, require_role

router = APIRouter(prefix="/api/v1/developers", tags=["developers"])


class Developer(SlugInput):
    name: str = Field(min_length=1, max_length=100)
    bio: str = Field(min_length=1, max_length=600)


@router.get("/me/profile")
async def mine(db: Database) -> Developer | None:
    require_role(db, "developer")
    row = db.execute(text("SELECT slug,name,bio FROM workflow.mine")).mappings().one_or_none()
    return Developer.model_validate(dict(row)) if row else None


@router.post("/me/profile")
async def save(db: Database, profile: Developer) -> dict[str, bool]:
    return outcome(
        db.execute(
            text("SELECT workflow.save_profile(:slug,:name,:bio)"), profile.model_dump()
        ).scalar_one()
    )


@router.get("/{slug}")
async def public_profile(
    response: Response,
    slug: Annotated[str, Depends(app_slug)],
    db: Annotated[Connection, Depends(open_catalog, scope="function")],
) -> Developer:
    row = (
        db.execute(
            text("SELECT slug,name,bio FROM public.developer_profiles WHERE slug=:slug"),
            {"slug": slug},
        )
        .mappings()
        .one_or_none()
    )
    if not row:
        raise HTTPException(404, "Developer not found.", headers=no_store)
    response.headers.update(no_store)
    return Developer.model_validate(dict(row))
