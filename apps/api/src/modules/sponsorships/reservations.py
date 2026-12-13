from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from pydantic import AwareDatetime, BaseModel, ConfigDict
from sqlalchemy import text

from dependencies.limits import write_limit
from modules.developers.access import Database, require_role
from modules.discovery.routes import Row, rows
from modules.sponsorships.simulation import CHECKOUT_CAPABILITY, checkout_enabled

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


# Keep the legacy flags for older clients. A pending hosted order is read-only.
BOOKINGS = f"""SELECT r.*, false AS polar_enabled,
    EXISTS (SELECT FROM sponsorship.polar_ledger
            WHERE placement=r.id AND status='PROCESSING') AS polar_pending,
    {CHECKOUT_CAPABILITY}
    FROM sponsorship.my_bookings r
    WHERE NOT EXISTS (SELECT FROM sponsorship.receipts o WHERE o.id=r.id
        AND o.environment IS NOT NULL AND o.environment<>:env)"""


@router.get("/placements/{pid}")
async def placement(db: Database, pid: UUID, request: Request) -> Row:
    found = rows(
        db,
        BOOKINGS + " AND r.id=:id",
        id=pid,
        enabled=checkout_enabled(request),
        env=getattr(request.scope.get("env"), "SCREELY_ENV", ""),
    )
    if not found:
        raise HTTPException(404, "Booking not found.")
    return found[0]


@router.get("/sponsorships/{cid}/reservations")
async def history(db: Database, cid: UUID, request: Request) -> list[Row]:
    return rows(
        db,
        BOOKINGS + " AND r.campaign=:cid ORDER BY r.ends DESC,r.id LIMIT 50",
        cid=cid,
        enabled=checkout_enabled(request),
        env=getattr(request.scope.get("env"), "SCREELY_ENV", ""),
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
