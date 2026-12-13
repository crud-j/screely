from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from pydantic import AwareDatetime, BaseModel, ConfigDict
from sqlalchemy import text

from dependencies.limits import write_limit
from modules.developers.access import Database, require_role
from modules.discovery.routes import Row, rows

router = APIRouter(prefix="/api/v1", tags=["reservations"])


class Renewal(BaseModel):
    model_config = ConfigDict(extra="forbid")
    key: UUID
    wait_if_full: bool = False


class Reservation(Renewal):
    starts: AwareDatetime


@router.get("/sponsorships/availability")
async def availability(db: Database, campaign: UUID, starts: AwareDatetime) -> Row:
    require_role(db, "developer")
    status = db.scalar(
        text("SELECT sponsorship.availability(:id,:starts)"), {"id": campaign, "starts": starts}
    )
    if not status:
        raise HTTPException(404, "Unknown campaign.")
    return {"starts": starts, "status": status}


def booking(db: Database, pid: UUID) -> Row:
    result = rows(db, "SELECT * FROM sponsorship.my_bookings WHERE id=:id", id=pid)
    if not result:
        raise HTTPException(404, "Booking not found.")
    return result[0]


@router.get("/placements/{pid}")
async def placement(db: Database, pid: UUID, request: Request) -> Row:
    from modules.sponsorships.polar import configured

    item = booking(db, pid)
    item["polar_enabled"] = configured(request.scope["env"])
    item["polar_pending"] = bool(
        db.scalar(
            text(
                "SELECT 1 FROM sponsorship.polar_ledger WHERE placement=:id AND status='PROCESSING'"
            ),
            {"id": pid},
        )
    )
    return item


@router.get("/sponsorships/{cid}/reservations")
async def history(db: Database, cid: UUID) -> list[Row]:
    return rows(
        db,
        """SELECT * FROM sponsorship.my_bookings WHERE campaign=:cid
      ORDER BY ends DESC,id LIMIT 50""",
        cid=cid,
    )


def allocate(
    db: Database, request: Renewal, cid: UUID | None = None, parent: UUID | None = None
) -> Row:
    require_role(db, "developer")
    result = db.scalar(
        text("SELECT sponsorship.reserve(:cid,:starts,:parent,:key,:wait_if_full)"),
        {"cid": cid, "parent": parent, "starts": None, **request.model_dump()},
    )
    if result == "MISSING":
        raise HTTPException(404, "Approved campaign or booking unavailable.")
    try:
        identifier = UUID(str(result))
    except ValueError:
        raise HTTPException(422 if result == "INVALID_DATE" else 409, result) from None
    return booking(db, identifier)


@router.post("/sponsorships/{cid}/reservations", dependencies=[write_limit])
async def reserve(db: Database, cid: UUID, request: Reservation) -> Row:
    return allocate(db, request, cid)


@router.post("/sponsorships/{cid}/waitlist", dependencies=[write_limit])
async def waitlist(db: Database, cid: UUID, request: Reservation) -> Row:
    return allocate(db, request.model_copy(update={"wait_if_full": True}), cid)


@router.post("/waitlist/{pid}/leave", dependencies=[write_limit])
async def leave(db: Database, pid: UUID) -> Row:
    require_role(db, "developer")
    if not db.scalar(text("SELECT sponsorship.leave_queue(:id)"), {"id": pid}):
        raise HTTPException(409, "Waitlist entry no longer available.")
    return {"ok": True}


@router.post("/placements/{pid}/renew", dependencies=[write_limit])
async def renew(db: Database, pid: UUID, request: Renewal) -> Row:
    return allocate(db, request, parent=pid)
