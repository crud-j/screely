from time import time
from typing import Any
from uuid import UUID

from workers import DurableObject, WorkerEntrypoint, asgi

from main import app
from modules.sponsorships.notices import consume, tick
from modules.sponsorships.polar import reconcile_polar


class RequestLimits(DurableObject):  # type: ignore[no-untyped-call]  # Workers SDK hook
    """One private instance per budget. SQLite operations are synchronous until the alarm."""

    async def admit(self, ceiling: int) -> bool:
        storage = self.ctx.storage
        sql = storage.sql
        now = int(time() * 1000)
        sql.exec("CREATE TABLE IF NOT EXISTS hits (at INTEGER NOT NULL)")
        sql.exec("DELETE FROM hits WHERE at <= ?", now - 60000)
        if sql.exec("SELECT count(*) AS n FROM hits").one().n >= ceiling:
            return False
        sql.exec("INSERT INTO hits VALUES (?)", now)
        await storage.setAlarm(now + 60001)
        return True

    async def alarm(self) -> None:
        # A delayed alarm must never erase a newer window.
        storage = self.ctx.storage
        storage.sql.exec("CREATE TABLE IF NOT EXISTS hits (at INTEGER NOT NULL)")
        storage.sql.exec("DELETE FROM hits WHERE at <= ?", int(time() * 1000) - 60000)


class Default(WorkerEntrypoint):
    async def fetch(self, request: Any) -> Any:
        return await asgi.fetch(app, request, self.env, self.ctx)

    async def scheduled(self, controller: Any, *args: Any) -> None:
        await tick(self.env)
        await reconcile_polar(self.env)

    async def queue(self, batch: Any, *args: Any) -> None:
        for message in batch.messages:
            try:
                await consume(self.env, UUID(str(message.body)))
                message.ack()
            except Exception:
                message.retry()
