import asyncio

from httpx import ASGITransport, AsyncClient

from main import app


def test_profile_requires_bearer_token() -> None:
    async def check() -> None:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            response = await client.get("/api/v1/users/me")

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"
        assert response.headers.get("cache-control") == "private, no-store"

    asyncio.run(check())
