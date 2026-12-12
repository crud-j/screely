from typing import Any, Protocol

from fastapi import HTTPException, Request


class ObjectStore(Protocol):
    async def put(self, key: str, data: bytes) -> None: ...
    async def get(self, key: str) -> bytes | None: ...
    async def delete(self, key: str) -> None: ...


class R2Store:
    def __init__(self, bucket: Any) -> None:
        self.bucket = bucket

    async def put(self, key: str, data: bytes) -> None:
        from pyodide.ffi import to_js

        await self.bucket.put(key, to_js(data))

    async def get(self, key: str) -> bytes | None:
        obj = await self.bucket.get(key)
        return bytes(await obj.arrayBuffer()) if obj else None

    async def delete(self, key: str) -> None:
        await self.bucket.delete(key)


def storage(request: Request) -> ObjectStore:
    bucket = getattr(request.scope.get("env"), "SCREENSHOTS", None)
    if bucket is None:
        raise HTTPException(503, "Media storage unavailable.")
    return R2Store(bucket)
