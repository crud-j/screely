import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.exc import SQLAlchemyError

from database.hyperdrive import database_available, database_lock
from integrations.supabase.auth import SupabaseAuthUnavailable, verify_access_token
from modules.users.profiles import Profile, get_own_profile

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/users", tags=["users"])
bearer = HTTPBearer(auto_error=False)
private_headers = {"Cache-Control": "private, no-store"}


def unauthorized() -> HTTPException:
    return HTTPException(
        status_code=401,
        detail="Authentication required.",
        headers={**private_headers, "WWW-Authenticate": "Bearer"},
    )


@router.get("/me", response_model=Profile)
async def read_my_profile(
    request: Request,
    response: Response,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> Profile:
    if credentials is None:
        raise unauthorized()

    env = request.scope.get("env")
    url = getattr(env, "SUPABASE_URL", None)
    key = getattr(env, "SUPABASE_PUBLISHABLE_KEY", None)
    binding = getattr(env, "HYPERDRIVE", None)
    unavailable = HTTPException(
        status_code=503, detail="Profile service unavailable.", headers=private_headers
    )
    if not url or not key or binding is None:
        logger.warning("Profile service bindings are incomplete")
        raise unavailable

    try:
        user_id = await verify_access_token(url, key, credentials.credentials)
        if user_id is None:
            raise unauthorized()
        if not await database_available():
            raise unavailable
        async with database_lock:
            profile = get_own_profile(binding, user_id)
    except (SupabaseAuthUnavailable, SQLAlchemyError, OSError, ValueError) as error:
        cause = type(error.__cause__).__name__ if error.__cause__ else type(error).__name__
        logger.warning("Profile dependency failed (%s)", cause)
        raise unavailable from error

    if profile is None:
        raise HTTPException(status_code=404, detail="Profile not found.", headers=private_headers)
    response.headers.update(private_headers)
    return profile
