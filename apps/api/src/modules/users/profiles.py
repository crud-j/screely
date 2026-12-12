from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.engine import Connection


class Profile(BaseModel):
    id: UUID
    display_name: str | None


def get_own_profile(connection: Connection, user_id: UUID) -> Profile | None:
    connection.execute(text("SET LOCAL ROLE screely_profile_reader"))
    connection.execute(
        text("SELECT set_config('request.jwt.claim.sub', :user_id, true)"),
        {"user_id": str(user_id)},
    )
    row = (
        connection.execute(
            text("SELECT id, display_name FROM public.profiles WHERE id = :user_id"),
            {"user_id": user_id},
        )
        .mappings()
        .one_or_none()
    )
    return Profile.model_validate(dict(row)) if row is not None else None
