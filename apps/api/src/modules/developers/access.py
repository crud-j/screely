from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.engine import Connection
from sqlalchemy.exc import SQLAlchemyError

from database.hyperdrive import transaction
from integrations.supabase.auth import SupabaseAuthUnavailable, verify_access_token
from modules.users.routes import bearer, private_headers, unauthorized


class SlugInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    slug: str = Field(max_length=80, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$")


async def authenticated_actor(
    request: Request,
    response: Response,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> UUID:
    if credentials is None:
        raise unauthorized()
    env = request.scope.get("env")
    unavailable = HTTPException(503, "Service unavailable.", headers=private_headers)
    if env is None or not all(
        getattr(env, key, None)
        for key in ("SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "HYPERDRIVE")
    ):
        raise unavailable
    try:
        actor = await verify_access_token(
            env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, credentials.credentials
        )
        if actor is None:
            raise unauthorized()
        response.headers.update(private_headers)
        return actor
    except (SupabaseAuthUnavailable, OSError, ValueError) as error:
        raise unavailable from error


Actor = Annotated[UUID, Depends(authenticated_actor)]


@asynccontextmanager
async def as_actor(request: Request, actor: UUID) -> AsyncIterator[Connection]:
    env = request.scope["env"]
    try:
        async with transaction(env.HYPERDRIVE) as db:
            db.execute(
                text(
                    "SELECT set_config('role','screely_workflow',true), "
                    "set_config('request.jwt.claim.sub', :actor, true)"
                ),
                {"actor": str(actor)},
            )
            yield db
    except (SQLAlchemyError, OSError, ValueError) as error:
        raise HTTPException(503, "Service unavailable.", headers=private_headers) from error


async def workflow(request: Request, actor: Actor) -> AsyncIterator[Connection]:
    async with as_actor(request, actor) as db:
        yield db


Database = Annotated[Connection, Depends(workflow, scope="function")]


def require_role(db: Connection, role: str) -> None:
    if not db.scalar(text("SELECT 1 FROM workflow.roles WHERE role=:role"), {"role": role}):
        raise HTTPException(403, "Role required.", headers=private_headers)


def outcome(code: int) -> dict[str, bool]:
    messages = {
        403: "Access denied.",
        404: "Submission not found.",
        409: "Slug taken or submission changed.",
        422: "Invalid decision.",
    }
    if code not in (200, 201):
        raise HTTPException(code, messages.get(code, "Request failed."), headers=private_headers)
    return {"ok": True}
