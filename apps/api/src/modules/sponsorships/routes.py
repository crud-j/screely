from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request, Response
from pydantic import Field
from sqlalchemy import text

from dependencies.limits import write_limit
from modules.catalog.routes import public_read
from modules.developers.access import Database, SlugInput, require_role
from modules.discovery.routes import Row, rows
from modules.submissions.routes import Decision

router = APIRouter(prefix="/api/v1", tags=["sponsorships"])
Page = Annotated[int, Query(ge=1, le=100000)]


class Card(SlugInput):
    plan: Literal["Silver", "Gold", "Diamond"]
    headline: str = Field(min_length=1, max_length=100)
    image: UUID


@router.get("/pricing-plans")
async def plans(request: Request, response: Response) -> list[Row]:
    response.headers["Cache-Control"] = "no-store"
    return await public_read(
        request, "SELECT plan,cents,currency,weight FROM sponsorship.pricing_plans ORDER BY cents"
    )


@router.get("/sponsorships")
async def campaigns(
    db: Database,
    review: bool = False,
    page: Page = 1,
    status: Literal["APPROVED", "PENDING", "REJECTED"] | None = None,
) -> list[Row]:
    require_role(db, "moderator" if review else "developer")
    return rows(
        db,
        """SELECT * FROM sponsorship.cards WHERE own=:own
        AND status<>'OLD' AND status=coalesce(:status,status)
        ORDER BY created_at DESC,version LIMIT 20 OFFSET :offset""",
        status=status,
        own=not review,
        offset=(page - 1) * 20,
    )


@router.get("/sponsorships/{cid}/report")
async def report(db: Database, cid: UUID) -> Row:
    require_role(db, "developer")
    data = rows(db, "SELECT * FROM sponsorship.reports WHERE campaign=:cid", cid=cid)
    if not data:
        raise HTTPException(404, "Campaign unavailable.")
    return data[0]


@router.get("/sponsorships/{cid:uuid}")
async def detail(db: Database, cid: UUID) -> list[Row]:
    result = rows(
        db,
        """SELECT * FROM sponsorship.cards WHERE id=:cid AND own
        ORDER BY created_at DESC,version LIMIT 20""",
        cid=cid,
    )
    if not result:
        raise HTTPException(404, "Campaign unavailable.")
    return result


def submit(db: Database, card: Card, cid: UUID | None) -> Row:
    require_role(db, "developer")
    result = db.scalar(
        text("""SELECT sponsorship.submit_card(
        :slug,:plan,:cid,:headline,:image)"""),
        {"cid": cid, **card.model_dump()},
    )
    if not result:
        raise HTTPException(409, "Check verified ownership, image and pending edits.")
    return {"id": result}


@router.post("/sponsorships", status_code=201, dependencies=[write_limit])
async def create(db: Database, card: Card) -> Row:
    return submit(db, card, None)


@router.post("/sponsorships/{cid}/versions", status_code=201, dependencies=[write_limit])
async def edit(db: Database, card: Card, cid: UUID) -> Row:
    return submit(db, card, cid)


@router.post("/sponsorships/{cid}/versions/{vid}/review", dependencies=[write_limit])
async def review(db: Database, cid: UUID, vid: UUID, decision: Decision) -> Row:
    require_role(db, "moderator")
    if not db.scalar(
        text("SELECT sponsorship.review_card(:cid,:vid,:decision,:reason)"),
        {"cid": cid, "vid": vid, **decision.model_dump()},
    ):
        raise HTTPException(409, "Version is no longer reviewable.")
    return {"ok": True}
