import os
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from uuid import uuid4

from graph_refinement.bootstrap import create_pipeline
from graph_refinement.core.context import OperationRequest
from neo4j import AsyncGraphDatabase


class ArchiveCoverTest(IsolatedAsyncioTestCase):
    async def test_replace_order_and_clear(self):
        auth = (os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])
        async with AsyncGraphDatabase.driver(
            os.environ["NEO4J_URL"], auth=auth
        ) as driver:
            async with driver.session(database="neo4j") as session:
                async with await session.begin_transaction() as tx:
                    try:
                        await self.check_group(tx)
                    finally:
                        await tx.rollback()

    async def check_group(self, tx):
        async def execute_transaction(callback):
            return await callback(tx)

        client = AsyncMock()
        client.execute_write_transaction.side_effect = execute_transaction
        pipeline = create_pipeline(client)
        owner, a, b = (str(uuid4()) for _ in range(3))
        await tx.run(
            """
            MERGE (r:Root {singletonKey:"ROOT"})
            CREATE (o:Archive:Series {id:$owner})-[:CONTAINS]->(w:Archive:Work)
            CREATE (w)-[:CONTAINS]->(:Archive:FileContainer {id:$a})
            CREATE (w)-[:CONTAINS]->(:Archive:FileContainer {id:$b})
        """,
            owner=owner,
            a=a,
            b=b,
        )

        async def update(id_list):
            await pipeline.execute(
                OperationRequest(
                    "ARCHIVE_COVER",
                    "1.0.0",
                    "",
                    "",
                    {
                        "archiveId": owner,
                        "orderedContainerIdList": id_list,
                    },
                )
            )

        async def read():
            result = await tx.run(
                """
                MATCH (:Archive {id:$owner})-[r:COVER]->(f)
                RETURN f.id AS id ORDER BY r.position
            """,
                owner=owner,
            )
            return [row["id"] async for row in result]

        await update([a, b])
        await update([b, a])
        self.assertEqual(await read(), [b, a])
        with self.assertRaises(ValueError):
            await update([a, a])
        await tx.run("MATCH ()-[r:CONTAINS]->({id:$b}) SET r.deletedAt=datetime()", b=b)
        with self.assertRaises(ValueError):
            await update([b])
        self.assertEqual(await read(), [b, a])
        await update([])
        self.assertEqual(await read(), [])
