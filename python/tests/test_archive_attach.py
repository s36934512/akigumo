import os
from unittest import IsolatedAsyncioTestCase, skipUnless
from unittest.mock import AsyncMock
from uuid import uuid4

from graph_refinement.bootstrap import create_pipeline
from graph_refinement.core.context import OperationRequest
from graph_refinement.operations.contains_position import ContainsPositionOperation
from neo4j import AsyncGraphDatabase


def parent(archive_id):
    return {"type": "ARCHIVE", "archiveId": archive_id}


class ArchiveAttachTest(IsolatedAsyncioTestCase):
    def test_reject_invalid_batch(self):
        operation = ContainsPositionOperation()
        for parent_list, child_list in [
            ([], ["a"]),
            ([parent("b")], []),
            ([parent("a"), parent("b")], ["b", "a"]),
            ([parent("b"), parent("b")], ["a"]),
            ([{"type": "ROOT"}], ["a", "a"]),
            ([{"type": "INVALID"}], ["a"]),
        ]:
            with self.subTest(parent_list=parent_list, child_list=child_list):
                with self.assertRaises(ValueError):
                    operation.validate(
                        dict(
                            action="ATTACH",
                            parentList=parent_list,
                            childArchiveIdList=child_list,
                        )
                    )

    @skipUnless(os.getenv("NEO4J_URL"), "requires Neo4j")
    async def test_product_and_trash_in_rolled_back_transaction(self):
        auth = (os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])
        async with AsyncGraphDatabase.driver(
            os.environ["NEO4J_URL"], auth=auth
        ) as driver:
            async with driver.session(database="neo4j") as session:
                async with await session.begin_transaction() as tx:
                    try:
                        await self.check_product(tx)
                    finally:
                        await tx.rollback()

    async def check_product(self, tx):
        async def execute_transaction(callback):
            return await callback(tx)

        client = AsyncMock()
        client.execute_write_transaction.side_effect = execute_transaction
        pipeline = create_pipeline(client)
        a, b, c, x, y = [str(uuid4()) for _ in range(5)]
        await tx.run(
            """
            MERGE (r:Root {singletonKey:"ROOT"})
            CREATE (a:Archive:Collection {id:$a})-[:CONTAINS {position:"a5"}]->(x:Archive:Work {id:$x})
            CREATE (b:Archive:Series {id:$b}), (c:Archive:Collection {id:$c})
            CREATE (r)-[:CONTAINS {position:"a1"}]->(y:Archive:Work {id:$y})
            CREATE (c)-[:CONTAINS {position:"a2",deletedAt:datetime(),deletionId:"trash"}]->(y)
            CREATE (a)-[:CONTAINS {position:"a0"}]->(c)
        """,
            a=a,
            b=b,
            c=c,
            x=x,
            y=y,
        )

        async def attach(parent_list, child_list):
            return await pipeline.execute(
                OperationRequest(
                    "CONTAINS_POSITION",
                    "1.0.0",
                    "",
                    "",
                    dict(
                        action="ATTACH",
                        parentList=list(map(parent, parent_list)),
                        childArchiveIdList=child_list,
                    ),
                )
            )

        for parent_list, child_list in [
            ([b, c], [x, y]),
            ([c], [a]),
            ([b], [a]),
            ([x], [y]),
        ]:
            with self.assertRaises(ValueError):
                await attach(parent_list, child_list)
        result = await attach([a, b], [x, y])
        self.assertEqual(result.metadata, {"createdCount": 3, "existingCount": 1})
        self.assertEqual(
            [row["position"] for row in result.records], ["a5", "a6", "a0", "a1"]
        )
        self.assertEqual((await attach([a, b], [x, y])).metadata["createdCount"], 0)
        result = await tx.run(
            """
            MATCH (c:Archive {id:$c})-[d:CONTAINS]->(y:Archive {id:$y})
            RETURN d.deletionId AS marker, d.deletedAt IS NOT NULL AS deleted
        """,
            c=c,
            y=y,
        )
        self.assertEqual(
            (await result.single()).data(), {"marker": "trash", "deleted": True}
        )
