import logging
from typing import Literal

from fastapi import FastAPI, Request, Response, status
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError

from database.hyperdrive import catalog_query
from modules.catalog.routes import router as catalog_router
from modules.developers.routes import router as developers_router
from modules.discovery.routes import router as discovery_router
from modules.media.routes import router as media_router
from modules.ownership.routes import router as ownership_router
from modules.sponsorships.notices import router as notices_router
from modules.sponsorships.polar import router as polar_router
from modules.sponsorships.reservations import router as reservations_router
from modules.sponsorships.rotation import router as rotation_router
from modules.sponsorships.routes import router as sponsorships_router
from modules.sponsorships.simulation import router as simulator_router
from modules.submissions.routes import router as submissions_router
from modules.users.routes import router as users_router

app = FastAPI(title="Screely API", version="0.1.0")
logger = logging.getLogger(__name__)


class Health(BaseModel):
    status: Literal["ok", "unavailable"]


@app.get("/health", response_model=Health)
@app.get("/health/live", response_model=Health)
async def liveness(response: Response) -> Health:
    response.headers["Cache-Control"] = "no-store"
    return Health(status="ok")


# Match the busiest public routes before walking the private workflow routers.
app.include_router(catalog_router)
app.include_router(rotation_router)
app.include_router(sponsorships_router)
app.include_router(users_router)
app.include_router(discovery_router)
app.include_router(media_router)
app.include_router(developers_router)
app.include_router(submissions_router)
app.include_router(ownership_router)
app.include_router(notices_router)
app.include_router(reservations_router)
app.include_router(simulator_router)
app.include_router(polar_router)


@app.get("/health/ready", response_model=Health, responses={503: {"model": Health}})
async def readiness(request: Request, response: Response) -> Health:
    response.headers["Cache-Control"] = "no-store"
    env = request.scope.get("env")
    binding = getattr(env, "HYPERDRIVE", None)
    if binding is not None:
        try:
            if await catalog_query(binding, "SELECT 1 AS ready") == [{"ready": 1}]:
                return Health(status="ok")
        except (SQLAlchemyError, OSError, ValueError):
            logger.warning("Database readiness probe failed")

    response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return Health(status="unavailable")


# Resolving the final route builds FastAPI's lazy dependency and validation
# contexts in the Python Worker snapshot, without opening a database connection.
app.url_path_for("readiness")
