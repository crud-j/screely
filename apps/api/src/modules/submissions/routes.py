from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import text

from modules.developers.access import Database, SlugInput, outcome, require_role

router = APIRouter(prefix="/api/v1/submissions", tags=["submissions"])


Term = Annotated[str, Field(max_length=80, pattern="^[a-z0-9]+(-[a-z0-9]+)*$")]


class Application(SlugInput):
    category: list[Term] = Field(default_factory=list, max_length=5)
    tag: list[Term] = Field(default_factory=list, max_length=10)
    platform: list[Term] = Field(default_factory=list, max_length=10)
    name: str = Field(min_length=1, max_length=120)
    summary: str = Field(min_length=1, max_length=280)
    description: str = Field(min_length=1, max_length=10000)
    previous: UUID | None = None


class Decision(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    decision: Literal["APPROVED", "REJECTED"]
    reason: str = Field(default="", max_length=600)

    @model_validator(mode="after")
    def validate_reason(self) -> "Decision":
        if self.decision == "REJECTED" and not self.reason:
            raise ValueError("Explain what the developer needs to change.")
        return self


class Attempt(BaseModel):
    id: UUID
    slug: str
    name: str
    developer: str
    summary: str
    description: str
    category: list[str]
    tag: list[str]
    platform: list[str]
    latest: bool
    status: str
    reason: str | None


@router.get("")
async def attempts(
    db: Database, page: Annotated[int, Query(ge=1, le=100000)] = 1, review: bool = False
) -> list[Attempt]:
    require_role(db, "moderator" if review else "developer")
    rows = db.execute(
        text("""
        SELECT id,slug,name,developer,summary,description,status,reason,
        ARRAY(SELECT c.slug FROM discovery.classification c WHERE c.attempt=a.id
              AND c.kind='category') category,
        ARRAY(SELECT c.slug FROM discovery.classification c WHERE c.attempt=a.id
              AND c.kind='tag') tag,
        ARRAY(SELECT c.slug FROM discovery.classification c WHERE c.attempt=a.id
              AND c.kind='platform') platform,
               row_number() OVER (PARTITION BY slug ORDER BY submitted_at DESC,id DESC)=1 AS latest
        FROM workflow.attempts a WHERE own=:own
        ORDER BY submitted_at DESC,id DESC LIMIT 20 OFFSET :offset
    """),
        {"own": not review, "offset": (page - 1) * 20},
    ).mappings()
    return [Attempt.model_validate(dict(row)) for row in rows]


@router.post("", status_code=201)
async def submit(db: Database, application: Application) -> dict[str, bool]:
    result = outcome(
        db.execute(
            text("""
        SELECT workflow.submit(:slug,:name,:summary,:description,:previous)
    """),
            application.model_dump(),
        ).scalar_one()
    )

    for kind in ("category", "tag", "platform"):
        for slug in set(getattr(application, kind)):
            inserted = db.scalar(
                text("""
                INSERT INTO discovery.classification(attempt,kind,slug)
                SELECT a.id,t.kind,t.slug FROM workflow.attempts a CROSS JOIN discovery.terms t
                WHERE a.own AND a.status='PENDING_REVIEW' AND a.slug=:app
                AND t.kind=:kind AND t.slug=:slug RETURNING 1
            """),
                {"kind": kind, "slug": slug, "app": application.slug},
            )
            if not inserted:
                raise HTTPException(422, "Unknown classification.")
    return result


@router.post("/{attempt}/review")
async def review_attempt(db: Database, attempt: UUID, decision: Decision) -> dict[str, bool]:
    return outcome(
        db.execute(
            text("SELECT workflow.review(:id,:decision,:reason)"),
            {"id": attempt, **decision.model_dump()},
        ).scalar_one()
    )
