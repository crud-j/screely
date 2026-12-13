from typing import Any
from uuid import UUID

from workers import WorkerEntrypoint, asgi

from main import app
from modules.sponsorships.notices import consume, tick


class Default(WorkerEntrypoint):
    async def fetch(self, request: Any) -> Any:
        return await asgi.fetch(app, request, self.env, self.ctx)

    async def scheduled(self, controller: Any, *args: Any) -> None:
        await tick(self.env)

    async def queue(self, batch: Any, *args: Any) -> None:
        for message in batch.messages:
            try:
                await consume(self.env, UUID(str(message.body)))
                message.ack()
            except Exception:
                message.retry()
