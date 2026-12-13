import secrets
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.engine import Connection

from dependencies.limits import write_limit
from modules.catalog.routes import app_slug
from modules.developers.access import Actor, Database, as_actor, require_role
from modules.discovery.routes import Row, rows
from modules.ownership.store import PROOF_PATH, digest, lookup, parse_store, read_proof

router = APIRouter(prefix="/api/v1", tags=["ownership"])
Slug = Annotated[str, Depends(app_slug)]
Page = Annotated[int, Query(ge=1, le=100000)]
FIELDS = """id,slug,name,developer,claimant,store,external_id,publisher,site,matched,
          method,evidence,status,expires_at,expires_at>now() AS active,reason,unowned,claim"""


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Start(Input):
    store_url: str = Field(default="", max_length=1000)


class Claim(Input):
    check_id: UUID


class Evidence(Input):
    method: Literal["account", "publisher"]
    reference: str = Field(min_length=10, max_length=600)


class Review(Input):
    decision: Literal["APPROVED", "REJECTED"]
    reason: str = Field(min_length=3, max_length=600)
    confirmed: bool = False


def require_change(ok: object) -> Row:
    if not ok:
        raise HTTPException(409, "This check has changed or is no longer eligible.")
    return {"ok": True}


def check(db: Connection, cid: UUID) -> Row:
    result = rows(db, f"SELECT {FIELDS} FROM workflow.checks WHERE id=:id", id=cid)
    if not result:
        raise HTTPException(404, "Ownership check unavailable.")
    return result[0]


@router.get("/developers/me/apps")
async def owned(db: Database, page: Page = 1) -> list[Row]:
    require_role(db, "developer")
    return rows(
        db,
        "SELECT * FROM workflow.owner_apps ORDER BY slug LIMIT 20 OFFSET :skip",
        skip=(page - 1) * 20,
    )


@router.post("/apps/{slug}/ownership-checks", status_code=201, dependencies=[write_limit])
async def start(request: Request, actor: Actor, slug: Slug, payload: Start) -> Row:
    try:
        item = parse_store(payload.store_url)
    except ValueError as exc:
        raise HTTPException(422, "Check the store link or request manual review.") from exc
    async with as_actor(request, actor) as db:
        require_role(db, "developer")
        if not db.scalar(text("SELECT 1 FROM workflow.mine")):
            raise HTTPException(403, "Set up your developer profile first.")
    title, publisher, site = await lookup(item)
    code = "screely-" + secrets.token_hex(24)
    async with as_actor(request, actor) as db:
        cid = db.scalar(
            text("""SELECT workflow.start_check(:slug,:store,:listing,:title,
            :seller,:site,:proof)"""),
            dict(
                slug=slug,
                store=item.store,
                listing=item.external_id,
                title=title,
                seller=publisher,
                site=site,
                proof=digest(code),
            ),
        )
        if cid is None:
            raise HTTPException(409, "Check app availability or try again later.")
        result = check(db, cid)
        if result["site"]:
            result.update(code=code, path=PROOF_PATH)
        return result


@router.get("/ownership-checks/{cid}")
async def get_check(db: Database, cid: UUID) -> Row:
    return check(db, cid)


@router.post("/ownership-checks/{cid}/verify", dependencies=[write_limit])
async def verify(request: Request, actor: Actor, cid: UUID) -> Row:
    async with as_actor(request, actor) as db:
        site = db.scalar(
            text("""SELECT site FROM workflow.checks WHERE id=:id AND own
            AND status='OPEN' AND expires_at>now() AND digest IS NOT NULL"""),
            {"id": cid},
        )
    if not site:
        raise HTTPException(409, "Start a new website check or provide manual evidence.")
    proof = await read_proof(site)
    if not proof:
        raise HTTPException(422, "Website verification file unavailable.")
    async with as_actor(request, actor) as db:
        return require_change(
            db.scalar(
                text("SELECT workflow.submit_proof(:id,'website',:proof)"),
                {"id": cid, "proof": proof},
            )
        )


@router.post("/ownership-checks/{cid}/evidence", dependencies=[write_limit])
async def evidence(db: Database, cid: UUID, payload: Evidence) -> Row:
    return require_change(
        db.scalar(
            text("SELECT workflow.submit_proof(:id,:method,:reference)"),
            {"id": cid, **payload.model_dump()},
        )
    )


@router.post("/apps/{slug}/claims", dependencies=[write_limit])
async def claim(db: Database, slug: Slug, payload: Claim) -> Row:
    return require_change(
        db.scalar(
            text("SELECT workflow.claim_app(:slug,:id)"), {"slug": slug, "id": payload.check_id}
        )
    )


@router.get("/claims")
async def claims(db: Database, review: bool = False, page: Page = 1) -> list[Row]:
    require_role(db, "moderator" if review else "developer")
    return rows(
        db,
        f"""SELECT {FIELDS} FROM workflow.checks WHERE own=:own
        ORDER BY created_at DESC,id LIMIT 20 OFFSET :skip""",
        own=not review,
        skip=(page - 1) * 20,
    )


@router.post("/{kind}/{cid}/review", dependencies=[write_limit])
async def review_check(
    db: Database, kind: Literal["claims", "ownership-checks"], cid: UUID, payload: Review
) -> Row:
    require_role(db, "moderator")
    if payload.decision == "APPROVED" and not payload.confirmed:
        raise HTTPException(422, "Independently verify the listing and applicant first.")
    return require_change(
        db.scalar(
            text("SELECT workflow.review_claim(:id,:claim,:decision,:reason)"),
            {
                "id": cid,
                "claim": kind == "claims",
                "decision": payload.decision,
                "reason": payload.reason,
            },
        )
    )
