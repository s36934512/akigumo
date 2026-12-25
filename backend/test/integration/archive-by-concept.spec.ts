import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { query } from "#app/modules/archive/archive-by-concept/archive-by-concept.cypher.js";

test("lists distinct concept references from root and nested archives", async () => {
    const conceptId = randomUUID();
    const directId = randomUUID();
    const keyId = randomUUID();
    const valueId = randomUUID();
    const deletedId = randomUUID();
    await driver.executeQuery(
        `MERGE (root:Root {singletonKey: "ROOT"})
         CREATE (c:Concept {id: $conceptId})
         CREATE (root)-[:CONTAINS]->(a:Archive {id: $directId})-[:HAS_CONCEPT]->(c)
         CREATE (a)-[:WITH]->(:Statement)-[:WITH]->(c)
         CREATE (a)-[:CONTAINS]->(:Archive {id: $keyId})-[:WITH]->(:Statement)-[:ABOUT_KEY]->(c)
         CREATE (a)-[:CONTAINS]->(:Archive {id: $valueId})-[:WITH]->(:Statement)-[:WITH]->(c)
         CREATE (a)-[:CONTAINS {deletedAt: datetime()}]->(:Archive {id: $deletedId})-[:HAS_CONCEPT]->(c)`,
        { conceptId, directId, keyId, valueId, deletedId },
    );

    async function listReferenceIds(id: string, showDeleted: boolean) {
        const result = await driver.executeQuery(query, {
            conceptIdList: [id],
            showDeleted,
        });
        return result.records[0].get("archiveList").sort();
    }

    const activeIdList = [directId, keyId, valueId];
    assert.deepEqual(
        await listReferenceIds(conceptId, false),
        activeIdList.sort(),
    );
    assert.deepEqual(
        await listReferenceIds(conceptId, true),
        [...activeIdList, deletedId].sort(),
    );
    assert.deepEqual(await listReferenceIds(randomUUID(), false), []);
});
