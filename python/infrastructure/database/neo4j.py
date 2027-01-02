import asyncio
from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Any, LiteralString

import structlog
from graph_refinement.core.config import config
from neo4j import AsyncDriver, AsyncGraphDatabase, AsyncManagedTransaction, AsyncSession


class Neo4jClient:
    """Share one driver per client and give each operation its own session."""

    def __init__(self) -> None:
        self.logger = structlog.get_logger(__name__)
        self.driver: AsyncDriver | None = None
        self._lifecycle_lock = asyncio.Lock()
        self._active_sessions = 0
        self._idle = asyncio.Event()
        self._idle.set()

    async def _connect_locked(self) -> AsyncDriver:
        """Called only while holding the lifecycle lock."""
        if self.driver is not None:
            return self.driver

        driver = AsyncGraphDatabase.driver(
            config.neo4j_url,
            auth=(config.neo4j_username, config.neo4j_password),
            max_connection_pool_size=10,
            connection_timeout=30,
        )
        try:
            await self._probe(driver)
        except (Exception, asyncio.CancelledError):
            try:
                await driver.close()
            except Exception:
                self.logger.exception("Failed to close uninitialized Neo4j driver")
            raise

        self.driver = driver
        self.logger.info("Connected to Neo4j")
        return driver

    async def connect(self) -> None:
        async with self._lifecycle_lock:
            await self._connect_locked()

    async def close(self) -> None:
        """Drain active sessions before closing. Call outside transaction callbacks."""
        async with self._lifecycle_lock:
            driver = self.driver
            if driver is None:
                return

            await self._idle.wait()
            self.driver = None
            await driver.close()
            self.logger.info("Disconnected from Neo4j")

    @staticmethod
    async def _probe(driver: AsyncDriver) -> None:
        """Verify that a query can run against the configured default database."""
        async with driver.session() as session:
            result = await session.run("RETURN 1 AS test")
            record = await result.single(strict=True)
            if record is None or record["test"] != 1:
                raise ConnectionError("Neo4j connectivity check failed")

    async def verify_connectivity(self) -> bool:
        """Check an existing driver without implicitly opening a new one."""
        async with self._lifecycle_lock:
            if self.driver is None:
                return False
            try:
                await self._probe(self.driver)
            except Exception:
                self.logger.exception("Neo4j connectivity check failed")
                return False
            return True

    @asynccontextmanager
    async def _session(self) -> AsyncGenerator[AsyncSession, None]:
        async with self._lifecycle_lock:
            driver = await self._connect_locked()
            self._active_sessions += 1
            self._idle.clear()

        try:
            async with driver.session() as session:
                yield session
        finally:
            # No await here. close() may hold the lock while waiting for this signal.
            self._active_sessions -= 1
            if self._active_sessions == 0:
                self._idle.set()

    async def execute_write_query(
        self,
        query: LiteralString,
        parameters: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        """Run a standalone auto-commit query outside GraphTransaction."""
        async with self._session() as session:
            result = await session.run(query, parameters or {})
            return await result.data()

    async def execute_write_transaction[T](
        self,
        callback: Callable[[AsyncManagedTransaction], Awaitable[T]],
    ) -> T:
        """Let the driver retry managed writes and propagate the final exception."""
        async with self._session() as session:
            return await session.execute_write(callback)
