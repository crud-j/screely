import asyncio

from httpx import ASGITransport, AsyncClient

from main import app


def test_health_without_external_configuration() -> None:
    async def check_health() -> None:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            for path in ("/health", "/health/live"):
                response = await client.get(path)
                assert response.status_code == 200
                assert response.json() == {"status": "ok"}
                assert response.headers["cache-control"] == "no-store"

            readiness = await client.get("/health/ready")
            assert readiness.status_code == 503
            assert readiness.json() == {"status": "unavailable"}
            assert readiness.headers["cache-control"] == "no-store"

    asyncio.run(check_health())
