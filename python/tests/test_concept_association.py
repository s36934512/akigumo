import os
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from uuid import uuid4

from graph_refinement.bootstrap import create_pipeline
from graph_refinement.core.context import OperationRequest
from neo4j import AsyncGraphDatabase


class ConceptAssociationTest(IsolatedAsyncioTestCase):
    async def test_merge_concept_and_replay_associations(self):
        auth = (os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])
        async with AsyncGraphDatabase.driver(
            os.environ["NEO4J_URL"], auth=auth
        ) as driver:
            async with driver.session(database="neo4j") as session:
                async with await session.begin_transaction() as tx:
                    try:
                        await self.check_associations(tx)
                    finally:
                        await tx.rollback()

    async def check_associations(self, tx):
        async def execute_transaction(callback):
            return await callback(tx)

        client = AsyncMock()
        client.execute_write_transaction.side_effect = execute_transaction
        pipeline = create_pipeline(client)
        archive, parent, existing, created = (str(uuid4()) for _ in range(4))
        await tx.run(
            """
            MERGE (:Root {singletonKey: "ROOT"})
            CREATE (:Archive {id: $archive}), (:Concept {id: $parent}),
                   (:Concept {id: $existing, name: "Rain"})
            """,
            archive=archive,
            parent=parent,
            existing=existing,
        )
        request = OperationRequest(
            "CONCEPT_ASSOCIATION",
            "1.0.0",
            str(uuid4()),
            "2",
            {
                "conceptPool": [
                    {"conceptId": created, "conceptProps": {"name": "Cloud"}}
                ],
                "taskList": [
                    {"targetId": target, "conceptIdList": [created, existing]}
                    for target in (archive, parent)
                ],
            },
        )
        for _ in range(2):
            result = await pipeline.execute(request)
            self.assertEqual(result.records, [{"associationCount": 4}])

        result = await tx.run(
            """
            MATCH (target)-[:HAS_CONCEPT]->(c:Concept)
            WHERE target.id IN $targetList
            RETURN target.id AS targetId, c.id AS conceptId, c.name AS name
            """,
            targetList=[archive, parent],
        )
        self.assertCountEqual(
            await result.data(),
            [
                {"targetId": target, "conceptId": concept, "name": name}
                for target in (archive, parent)
                for concept, name in ((created, "Cloud"), (existing, "Rain"))
            ],
        )
