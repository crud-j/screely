import json
from types import SimpleNamespace
from typing import Any
from uuid import UUID

from workers import Response, WorkerEntrypoint, asgi

from main import app
from modules.sponsorships.notices import consume, tick
from modules.sponsorships.polar import reconcile_polar


class Default(WorkerEntrypoint):
    """RPC only. Each invocation gets its own configuration from the API binding."""

    async def fetch(self, request: Any) -> Response:
        # Cloudflare requires a registered handler even on a private RPC Worker.
        # A plain fetch must never dispatch FastAPI without trusted configuration.
        return Response("Not found", status=404)

    def _bindings(self, config: str) -> SimpleNamespace:
        env = SimpleNamespace(**json.loads(config))
        for name in ("HYPERDRIVE", "REQUEST_LIMITS", "SCREENSHOTS", "NOTICES"):
            setattr(env, name, getattr(self.env, name, None))
        return env

    async def serve(self, request: Any, config: str) -> Any:
        return await asgi.fetch(app, request, self._bindings(config), self.ctx)

    async def run_jobs(self, config: str) -> None:
        env = self._bindings(config)
        await tick(env)
        await reconcile_polar(env)

    async def deliver(self, config: str, notice: str) -> None:
        await consume(self._bindings(config), UUID(notice))
