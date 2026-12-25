import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { getArchiveParentsCypher } from "#app/modules/archive/archive-parents/archive-parents.cypher.js";

test("reads only active direct parents in a rolled-back Neo4j transaction", async ({
    onTestFinished,
}) => {
    const session = driver.session({ database: "neo4j" });
    const tx = session.beginTransaction();
    onTestFinished(async () => {
        await tx.rollback();
        await session.close();
    });

    const archiveId = randomUUID();
    const firstId = randomUUID();
    const secondId = randomUUID();
    const root = { type: "ROOT" };
    const first = { type: "ARCHIVE", archiveId: firstId };
    const second = { type: "ARCHIVE", archiveId: secondId };
    const parameterMap = { archiveId, firstId, secondId };

    async function checkParentList(expectedList: { type: string; archiveId?: string }[]) {
        const result = await tx.run(getArchiveParentsCypher, { archiveId });
        const parentList = result.records.map((record) => record.get("parent"));
        assert.equal(parentList.length, expectedList.length);
        assert.deepEqual(new Set(parentList), new Set(expectedList));
    }

    await tx.run(
        `MERGE (root:Root {singletonKey: "ROOT"})
         CREATE (child:Archive {id: $archiveId})
         CREATE (first:Archive {id: $firstId})
         CREATE (second:Archive {id: $secondId})
         CREATE (root)-[:CONTAINS]->(:Archive {id: randomUUID()})-[:CONTAINS]->(first)
         CREATE (child)-[:CONTAINS]->(:Archive {id: randomUUID()})
         CREATE (second)-[:CONTAINS {deletedAt: datetime()}]->(child)`,
        parameterMap,
    );
    await checkParentList([]);

    await tx.run(
        `MATCH (first:Archive {id: $firstId}), (child:Archive {id: $archiveId})
         CREATE (first)-[:CONTAINS]->(child)
         CREATE (first)-[:CONTAINS]->(child)`,
        parameterMap,
    );
    await checkParentList([first]);

    await tx.run(
        `MATCH (:Archive {id: $secondId})-[r:CONTAINS]->(:Archive {id: $archiveId})
         REMOVE r.deletedAt`,
        parameterMap,
    );
    await checkParentList([first, second]);

    await tx.run(
        `MATCH (root:Root {singletonKey: "ROOT"}), (child:Archive {id: $archiveId})
         CREATE (root)-[:CONTAINS]->(child)`,
        parameterMap,
    );
    await checkParentList([root, first, second]);

    await tx.run(
        `MATCH (:Archive)-[r:CONTAINS]->(:Archive {id: $archiveId})
         SET r.deletedAt = datetime()`,
        parameterMap,
    );
    await checkParentList([root]);

    await tx.run(
        `MATCH (:Root)-[r:CONTAINS]->(:Archive {id: $archiveId})
         SET r.deletedAt = datetime()`,
        parameterMap,
    );
    await checkParentList([]);
});
