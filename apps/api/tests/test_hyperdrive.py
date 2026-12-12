import asyncio

import pytest

from database.hyperdrive import database_turn


def test_fifo_and_cancelled_waiter() -> None:
    order: list[int] = []

    async def run(number: int) -> None:
        async with database_turn():
            order.append(number)
            await asyncio.sleep(0)
            order.append(-number)

    async def check() -> None:
        async with database_turn():
            tasks = [asyncio.create_task(run(i)) for i in (1, 2, 3)]
            await asyncio.sleep(0)
            tasks[1].cancel()
            with pytest.raises(asyncio.CancelledError):
                await tasks[1]
            assert order == []
        await asyncio.gather(tasks[0], tasks[2])
        assert order == [1, -1, 3, -3]

    asyncio.run(check())


def test_timeout_and_error_release_the_queue() -> None:
    async def check() -> None:
        with pytest.raises(ValueError, match="transaction"):
            async with database_turn():
                with pytest.raises(TimeoutError):
                    async with database_turn(timeout=0.01):
                        pytest.fail("Database turn overlapped")
                raise ValueError("transaction")
        async with database_turn(timeout=0.01):
            pass

    asyncio.run(check())
