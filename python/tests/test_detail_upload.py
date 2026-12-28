import os
from unittest import IsolatedAsyncioTestCase
from uuid import uuid4

from neo4j import AsyncGraphDatabase

from graph_refinement.core.context import ExecutionContext, OperationRequest
from graph_refinement.operations.archive_cover import ArchiveCoverOperation
from graph_refinement.operations.file_create_derived import FileCreateDerivedOperation
from graph_refinement.operations.archive_uncompress import ArchiveUncompressOperation
from graph_refinement.operations.file_registry import FileRegistryOperation


def new_id():
    return str(uuid4())


def entry(file_id, container=None):
    return dict(fileId=file_id, archiveId=container or file_id,
                archiveProps={"name": "same.txt"}, fileProps={"originalName": "same.txt"})


async def execute(tx, operation, payload):
    operation.validate(payload)
    request = OperationRequest(operation.operation, "1.0.0", "", "", payload)
    return await operation.execute(ExecutionContext(request), tx)


class DetailUploadTest(IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        auth = (os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])
        driver = AsyncGraphDatabase.driver(os.environ["NEO4J_URL"], auth=auth)
        self.addAsyncCleanup(driver.close)
        session = driver.session(database="neo4j")
        self.addAsyncCleanup(session.close)
        self.tx = await session.begin_transaction()
        self.addAsyncCleanup(self.tx.rollback)

    async def register(self, parent, operation, item, **extra):
        return await execute(self.tx, FileRegistryOperation(), dict(
            parent=dict(type="ARCHIVE", archiveId=parent),
            target=dict(operation=operation, archiveId=parent),
            itemList=[item], **extra))

    async def test_import(self):
        for label in ["Series", "Collection"]:
            parent, work, file = new_id(), new_id(), new_id()
            await self.tx.run(f"CREATE (:Archive)-[:CONTAINS]->(:Archive:{label} {{id:$id}})", id=parent)
            for _ in range(2):
                await self.register(parent, "IMPORT_WORK", entry(file),
                                    work=dict(archiveId=work, archiveProps={}))
            result = await self.tx.run("""
                MATCH (:Archive {id:$parent})-[:CONTAINS]->(:Work {id:$work})
                      -[:CONTAINS]->(:FileContainer)-[:DISPLAY_AS]->(:File {id:$file})
                RETURN count(*) AS n
            """, parent=parent, work=work, file=file)
            self.assertEqual((await result.single())["n"], 1)
            with self.assertRaises(ValueError):
                await self.register(parent, "APPEND_FILES", entry(new_id()))

    async def test_append_extract_and_version_replay(self):
        work, a, b, source, child = [new_id() for _ in range(5)]
        await self.tx.run("CREATE (:Archive)-[:CONTAINS]->(:Archive:Work {id:$id})", id=work)
        await self.register(work, "APPEND_FILES", entry(a))
        await self.tx.run("MATCH (w:Work {id:$w}),(a:Archive {id:$a}) CREATE (w)-[:COVER]->(a)", w=work,a=a)
        await self.register(work, "APPEND_FILES", entry(b))
        for _ in range(2):
            await execute(self.tx, ArchiveUncompressOperation(), dict(
                target=dict(archiveId=work,operation="APPEND_FILES",compression="EXTRACT"),
                fileId=source, archiveId=work, fileProps={"name":"a.zip"},
                childrenArchiveList=[entry(child)]))
        v1, v2, preview = new_id(), new_id(), new_id()
        await self.register(a, "NEW_VERSION", entry(v1,a))
        await self.register(a, "NEW_VERSION", entry(v2,a), derived=dict(
            originalFileId=v2, originalFileProps={}, fileId=preview,fileProps={}))
        await self.register(a, "NEW_VERSION", entry(v1,a))
        result = await self.tx.run("""
            MATCH (w:Work {id:$work})-[:COVER]->(a:FileContainer {id:$a}),
                  (w)-[:SOURCE_OF]->(:FileContainer {id:$source}),
                  (a)-[:CONTAINS]->(:File {id:$a})-[:NEXT]->(:File {id:$v1})
                  -[:NEXT]->(:File {id:$v2})-[:DERIVED]->(d:File {id:$preview}),
                  (a)-[:DISPLAY_AS]->(d), (w)-[r:CONTAINS]->(f:Archive)
            WITH f,r ORDER BY r.position RETURN collect(f.id) AS children
        """,work=work,a=a,source=source,v1=v1,v2=v2,preview=preview)
        self.assertEqual((await result.single())["children"],[a,b,child])

    async def read_cover(self, owner):
        result = await self.tx.run("""
            MATCH (:Archive {id:$id})-[cover:COVER]->(image)
            RETURN image.id AS id ORDER BY cover.position
        """, id=owner)
        return [row["id"] async for row in result]

    async def test_layout_uses_confirmed_order_once(self):
        parent, work, first, second = [new_id() for _ in range(4)]
        await self.tx.run("CREATE (:Archive)-[:CONTAINS]->(:Archive:Series {id:$id})", id=parent)
        payload = dict(
            parent=dict(type="ARCHIVE", archiveId=parent),
            itemList=[dict(entry(first), isCoverImage=True), dict(entry(second), isCoverImage=True)],
            layout=dict(
                planId=new_id(), target=dict(archiveId=parent, operation="IMPORT_WORK"),
                revision="1", workList=[dict(archiveId=work, archiveProps={})], sourceList=[],
                groupList=[
                    dict(owner="target", childList=[work]),
                    dict(owner=work, childList=[second, first]),
                ],
            ),
        )
        for _ in range(2):
            await execute(self.tx, FileRegistryOperation(), payload)
        self.assertEqual(await self.read_cover(work), [second])
        self.assertEqual(await self.read_cover(parent), [second])

    async def test_extraction_replay_after_clear(self):
        work, source, first, second, new_text = [new_id() for _ in range(5)]
        await self.tx.run("CREATE (:Archive)-[:CONTAINS]->(:Archive:Work {id:$id})", id=work)

        async def extract():
            await execute(self.tx, ArchiveUncompressOperation(), dict(
                target=dict(archiveId=work, operation="APPEND_FILES", compression="EXTRACT"),
                fileId=source, archiveId=work, fileProps={"name": "a.zip"},
                childrenArchiveList=[entry(new_text), dict(entry(first), isCoverImage=True),
                                     dict(entry(second), isCoverImage=True)]))

        await extract()
        await extract()
        self.assertEqual(await self.read_cover(work), [first])
        for selected in [[second], []]:
            await execute(self.tx, ArchiveCoverOperation(), dict(
                archiveId=work, orderedContainerIdList=selected))
            await extract()
            self.assertEqual(await self.read_cover(work), selected)

    async def test_delayed_preview_initializes_once(self):
        work, source, preview = new_id(), new_id(), new_id()
        await self.tx.run("CREATE (:Archive)-[:CONTAINS]->(:Archive:Work {id:$id})", id=work)
        await self.register(work, "APPEND_FILES", entry(source))

        self.assertEqual(await self.read_cover(work), [])
        for _ in range(2):
            await execute(self.tx, FileCreateDerivedOperation(), dict(
                originalFileId=source, originalFileProps={}, fileId=preview,
                fileProps={}, isCoverImage=True))
            self.assertEqual(await self.read_cover(work), [source])
