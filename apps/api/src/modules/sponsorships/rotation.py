import hmac
from collections.abc import Callable
from contextlib import asynccontextmanager
from secrets import randbelow
from time import time
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import text

from dependencies.limits import limit_catalog
from modules.catalog.routes import open_catalog, public_read
from modules.discovery.routes import Row
from modules.sponsorships.simulation import Sandbox, sandbox

router = APIRouter(
    prefix="/api/v1/sponsored-apps",
    tags=["catalog"],
    dependencies=[Depends(sandbox), Depends(limit_catalog)],
)


def draw(cards: list[Row], ticket: Callable[[int], int] = randbelow) -> list[Row]:
    pool = cards.copy()
    winners: list[Row] = []
    while pool and len(winners) < 3:
        offset = ticket(sum(c["weight"] for c in pool))
        for item in pool:
            offset -= item["weight"]
            if offset < 0:
                winners.append(item)
                pool = [c for c in pool if c["slug"] != item["slug"]]
                break
    return winners


class Display(BaseModel):
    did: UUID
    pid: UUID
    vid: UUID
    pos: int = Field(ge=1, le=3)
    exp: int
    env: str

    def sign(self, key: str) -> str:
        data = self.model_dump_json().encode()
        return data.hex() + "." + hmac.digest(key.encode(), b"display:" + data, "sha256").hex()


class Event(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reference: str = Field(max_length=900)
    kind: Literal["impression", "click"]


def decode(token: str, key: str, env: str) -> Display:
    try:
        raw, mac = token.split(".")
        data = bytes.fromhex(raw)
        if not hmac.compare_digest(
            hmac.digest(key.encode(), b"display:" + data, "sha256"), bytes.fromhex(mac)
        ):
            raise ValueError
        ref = Display.model_validate_json(data)
        if ref.env != env or ref.exp <= time():
            raise ValueError
        return ref
    except (ValidationError, ValueError):
        raise HTTPException(422, "Invalid display reference.") from None


@router.get("")
async def sponsored(request: Request, response: Response, env: Sandbox) -> list[Row]:
    response.headers["Cache-Control"] = "private, no-store"
    # Select only a constant query, never interpolate a request parameter.
    statements = {
        "local-db": "SELECT * FROM sponsorship.active_cards WHERE environment='local-db' LIMIT 9",
        "staging": "SELECT * FROM sponsorship.active_cards WHERE environment='staging' LIMIT 9",
        "ci": "SELECT * FROM sponsorship.active_cards WHERE environment='ci' LIMIT 9",
    }
    pool = await public_read(request, statements[env])
    result = []
    for i, card in enumerate(draw(pool), 1):
        ref = Display(
            did=uuid4(),
            pid=card["placement"],
            vid=card["version"],
            pos=i,
            exp=int(time()) + 600,
            env=env,
        )
        result.append(
            {
                **{k: card[k] for k in ("name", "slug", "image", "alt", "headline")},
                "reference": ref.sign(request.scope["env"].SIMULATOR_KEY),
            }
        )
    return result


@router.post("/events", status_code=204)
async def measure(request: Request, data: Event, env: Sandbox) -> None:
    ref = decode(data.reference, request.scope["env"].SIMULATOR_KEY, env)
    async with asynccontextmanager(open_catalog)(request) as db:
        db.scalar(
            text("SELECT sponsorship.record_event(:did,:kind,:pid,:vid,:pos,:env)"),
            {**ref.model_dump(), "kind": data.kind},
        )
