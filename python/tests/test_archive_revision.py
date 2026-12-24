import os
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from uuid import uuid4

from graph_refinement.bootstrap import create_pipeline
from graph_refinement.core.context import OperationRequest
from neo4j import AsyncGraphDatabase


class ArchiveRevisionTest(IsolatedAsyncioTestCase):
    async def test_archive_mutations(self):
        auth = (os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])
        async with AsyncGraphDatabase.driver(
            os.environ["NEO4J_URL"], auth=auth
        ) as driver:
            async with driver.session(database="neo4j") as session:
                async with await session.begin_transaction() as tx:
                    try:
                        await self.check_revision_changes(tx)
                    finally:
                        await tx.rollback()

    async def check_revision_changes(self, tx):
        async def execute_transaction(callback):
            return await callback(tx)

        client = AsyncMock()
        client.execute_write_transaction.side_effect = execute_transaction
        pipeline = create_pipeline(client)

        async def execute_operation(name, payload):
            request = OperationRequest(name, "1.0.0", "", "", payload)
            return await pipeline.execute(request)

        parent_id = str(uuid4())
        child_id = str(uuid4())
        parent = {"type": "ARCHIVE", "archiveId": parent_id}
        await tx.run(
            """
            MERGE (:Root {singletonKey:"ROOT"})
            CREATE (:Archive {id:$id})
            """,
            id=parent_id,
        )

        async def read_revision():
            result = await tx.run(
                """
                MATCH (p:Archive {id:$id}), (r:Root {singletonKey:"ROOT"})
                RETURN coalesce(p._collectionRevision, 1), coalesce(r._archiveDataRevision, 1)
                """,
                id=parent_id,
            )
            return tuple(await result.single(strict=True))

        _, initial_revision = await read_revision()
        await execute_operation(
            "ARCHIVE_CREATE",
            {
                "archiveId": child_id,
                "archiveType": "WORK",
                "parentList": [parent],
                "archiveProps": {
                    "name": "Test",
                    "sourceCreatedAt": "2026-01-01T00:00:00.123Z",
                    "sourceUpdatedAt": "2026-01-02T00:00:00.123Z",
                },
            },
        )
        self.assertEqual(await read_revision(), (2, initial_revision + 1))
        deletion = {"deletionId": str(uuid4()), "parent": parent}
        await execute_operation(
            "ARCHIVE_DELETE", {**deletion, "archiveIdList": [child_id]}
        )
        self.assertEqual(await read_revision(), (3, initial_revision + 1))
        await execute_operation(
            "ARCHIVE_RESTORE",
            {
                "itemList": [{**deletion, "excludedArchiveIdList": []}],
            },
        )
        self.assertEqual(await read_revision(), (4, initial_revision + 1))
        await execute_operation(
            "CONTAINS_POSITION",
            {
                "action": "REMOVE",
                "parentType": "ARCHIVE",
                "parentId": parent_id,
                "childId": child_id,
            },
        )
        self.assertEqual(await read_revision(), (5, initial_revision + 1))

        file_id = str(uuid4())
        await execute_operation(
            "FILE_REGISTRY",
            {
                "parent": parent,
                "itemList": [
                    {
                        "fileId": file_id,
                        "archiveId": file_id,
                        "archiveProps": {"name": "source"},
                        "fileProps": {},
                    }
                ],
            },
        )
        self.assertEqual(await read_revision(), (6, initial_revision + 2))
        work_id = str(uuid4())
        await execute_operation(
            "ARCHIVE_UNCOMPRESS",
            {
                "fileId": file_id,
                "archiveId": work_id,
                "archiveProps": {"name": "work"},
                "childrenArchiveList": [
                    {
                        "fileId": str(uuid4()),
                        "archiveId": str(uuid4()),
                        "position": "a0",
                        "archiveProps": {"name": "child"},
                        "fileProps": {},
                    }
                ],
            },
        )
        self.assertEqual(await read_revision(), (7, initial_revision + 3))

        # Updating sort keys on an existing placement changes the data revision only.
        await execute_operation(
            "ARCHIVE_CREATE",
            {
                "archiveId": work_id,
                "archiveType": "WORK",
                "parentList": [parent],
                "archiveProps": {
                    "name": "Renamed",
                    "sourceCreatedAt": "2026-03-01T00:00:00Z",
                    "sourceUpdatedAt": "2026-03-02T00:00:00Z",
                },
            },
        )
        self.assertEqual(await read_revision(), (7, initial_revision + 4))

        await execute_operation(
            "CONTAINS_POSITION",
            {
                "action": "APPEND",
                "parentType": "ARCHIVE",
                "parentId": parent_id,
                "childId": child_id,
            },
        )
        self.assertEqual(await read_revision(), (8, initial_revision + 4))
        await execute_operation(
            "CONTAINS_POSITION",
            {
                "action": "REORDER_BATCH",
                "parentType": "ARCHIVE",
                "parentId": parent_id,
                "orderedChildIdList": [child_id, work_id],
            },
        )
        self.assertEqual(await read_revision(), (9, initial_revision + 4))
