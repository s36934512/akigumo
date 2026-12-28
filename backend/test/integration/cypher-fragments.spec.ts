import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { query as detailQuery } from "#app/modules/archive/archive-by-id/archive-by-id.cypher.js";
import { candidateQuery } from "#app/modules/recommendation/recommendation-random/recommendation-random.cypher.js";

test("nested recommendation scope checks the collection's own placement independently", async () => {
    const collectionId = randomUUID();
    const conceptId = randomUUID();
    const archiveId = randomUUID();
    const params = { collectionId, conceptId, archiveId };
    await driver.executeQuery(
        `MATCH (root:Root {singletonKey:"ROOT"})
         CREATE (root)-[:CONTAINS {deletedAt:datetime()}]->(p:Archive:Collection {id:$collectionId}),
            (:Other {singletonKey:"ROOT"})-[:CONTAINS]->(p),
            (p)-[:CONTAINS {position:"a0"}]->(a:Archive {id:$archiveId}),
            (a)-[:WITH]->(:Statement)-[:ABOUT_KEY]->(:Concept {id:$conceptId})`,
        params,
    );
    expect(
        (await driver.executeQuery(candidateQuery, params)).records,
    ).toHaveLength(0);
    await driver.executeQuery(
        `MATCH (root:Root {singletonKey:"ROOT"}), (p:Archive {id:$collectionId})
         CREATE (root)-[:CONTAINS]->(p)`,
        params,
    );
    const result = await driver.executeQuery(candidateQuery, params);
    expect(result.records.map((row) => row.get("id"))).toEqual([archiveId]);
});

test("detail checks deleted placements per item and excludes invalid parents", async () => {
    const mixed = randomUUID();
    const removed = randomUUID();
    const invalid = randomUUID();
    await driver.executeQuery(
        `MATCH (root:Root {singletonKey:"ROOT"})
         CREATE (root)-[:CONTAINS]->(a:Archive {id:$mixed}),
            (:Archive)-[:CONTAINS {deletedAt:datetime()}]->(a),
            (root)-[:CONTAINS {deletedAt:datetime()}]->(:Archive {id:$removed}),
            (:Other)-[:CONTAINS]->(:Archive {id:$invalid})`,
        { mixed, removed, invalid },
    );
    const result = await driver.executeQuery(detailQuery, {
        archiveList: [
            { archiveId: mixed, showDeleted: false },
            { archiveId: removed, showDeleted: false },
            { archiveId: removed, showDeleted: true },
            { archiveId: invalid, showDeleted: true },
        ],
    });
    expect(result.records.map((row) => row.get("archiveId")).sort()).toEqual(
        [mixed, removed].sort(),
    );
});
