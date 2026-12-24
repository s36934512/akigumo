import asyncio
import os
from unittest import IsolatedAsyncioTestCase, skipUnless
from uuid import uuid4

from graph_refinement.bootstrap import create_pipeline, initialize_root
from graph_refinement.core.context import OperationRequest
from graph_refinement.operations.equivalence import maintain_projection
from infrastructure.database.neo4j import Neo4jClient


@skipUnless(os.getenv("EQUIVALENCE_DISPOSABLE_DB") == "1", "requires disposable Neo4j")
class EquivalenceTest(IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = Neo4jClient()
        self.addAsyncCleanup(self.client.close)
        await initialize_root(self.client)
        self.pipeline = create_pipeline(self.client)
        self.query = self.client.execute_write_query
        await self.query("MATCH (c:Concept) DETACH DELETE c")
        await self.query("MATCH (g:EquivalenceGroup) DETACH DELETE g")
        await self.query("UNWIND split('abcdefgh','') AS id CREATE (:Concept {id:id})")

    async def change(self, *pair_list, action="add", key=None):
        return await self.pipeline.execute(OperationRequest(
            "CONCEPT_EQUIVALENCE", "1.0.0", key or str(uuid4()), "1",
            {"action": action, "itemList": [
                {"sourceId": a, "targetId": b} for a, b in pair_list
            ]}))

    async def delete(self, node):
        await self.pipeline.execute(OperationRequest(
            "CONCEPT_DELETE", "1.0.0", str(uuid4()), "2",
            {"itemList": [{"conceptId": node}]}))

    async def check(self, *expected):
        self.assertTrue(await self.client.execute_write_transaction(maintain_projection))
        result = await self.query("""
            MATCH (c)-[:MEMBER_OF]->(g) WITH c,g ORDER BY c.id
            RETURN g.id, collect(c.id) AS members
        """)
        self.assertEqual(sorted("".join(r["members"]) for r in result), sorted(expected))

    async def test_projection(self):
        key = str(uuid4())
        await self.change("ab", "ba", key=key)
        await self.change("ba")
        await self.check("ab")
        await self.change("cd", "ef", "gh")
        await self.change("bc", "de", "fg", "ca")
        await self.check("abcdefgh")
        await self.change("ab", action="remove")
        await self.change("ab", key=key)
        await self.check("abcdefgh")
        await self.change("de", "fg", action="remove")
        await self.check("abcd", "ef", "gh")
        await self.delete("c")
        await self.check("ef", "gh")
        for pair in ["aa", "ax", "ac"]:
            with self.assertRaises(ValueError):
                await self.change("ah", pair)
        await self.check("ef", "gh")
        await self.query("MATCH ()-[r:MEMBER_OF]->() DELETE r")
        self.assertFalse(await self.client.execute_write_transaction(maintain_projection))
        await self.client.execute_write_transaction(lambda tx: maintain_projection(tx, True))
        await self.check("ef", "gh")

    async def test_concurrent(self):
        await asyncio.gather(self.change("ab"), self.change("cd"), self.change("bc"))
        await self.check("abcd")
        await asyncio.gather(self.delete("b"), self.change("cd", action="remove"),
                             self.change("de"), self.change("ef"))
        await self.check("def")

    async def test_rebuild_and_rollback(self):
        await self.change("ab", "bc")
        async with self.client.driver.session() as session:
            async with await session.begin_transaction() as tx:
                from graph_refinement.operations.equivalence import delete_equivalence
                await delete_equivalence(tx, ["b"])
                await tx.rollback()
        await self.check("abc")
        await asyncio.gather(
            self.client.execute_write_transaction(lambda tx: maintain_projection(tx, True)),
            self.change("cd"), self.change("de"),
        )
        await self.check("abcde")
