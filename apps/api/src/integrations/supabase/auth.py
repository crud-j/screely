import asyncio
import logging
from uuid import UUID

from pydantic import BaseModel

logger = logging.getLogger(__name__)


class SupabaseAuthUnavailable(Exception):
    """Supabase Auth could not verify the request."""


class AuthUser(BaseModel):
    id: UUID


async def verify_access_token(url: str, publishable_key: str, token: str) -> UUID | None:
    from workers import fetch

    try:
        async with asyncio.timeout(8):
            response = await fetch(
                f"{url.rstrip('/')}/auth/v1/user",
                headers={"apikey": publishable_key, "Authorization": f"Bearer {token}"},
                redirect="manual",
            )
            if response.status in (400, 401, 403):
                return None
            if not response.ok:
                logger.warning("Supabase Auth returned HTTP %s", response.status)
                raise SupabaseAuthUnavailable
            user = AuthUser.model_validate(await response.json())
    except Exception as error:
        raise SupabaseAuthUnavailable from error
    return user.id
