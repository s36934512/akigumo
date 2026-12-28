import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { initializeSearchIndex } from "#app/infrastructure/meilisearch/index.js";
import { globalSearchRouter } from "#app/modules/search/global-search/global-search.handler.js";
import { findSearchArchiveList } from "#app/modules/search/global-search/global-search.graph-repository.js";
import { initializeArchiveSearchIndex } from "#app/modules/search/index/archive/archive-index.settings.js";
import { initializeConceptSearchIndex } from "#app/modules/search/index/ontology/ontology-index.settings.js";
import { syncSearchEntity } from "#app/modules/search/sync/search-sync.handler.js";

beforeAll(async () => {
    await initializeSearchIndex();
    await Promise.all([
        initializeArchiveSearchIndex(),
        initializeConceptSearchIndex(),
    ]);
});

test("merges field and concept matches across live parents and ignores deleted placements", async () => {
    const keyword = "Cirrostratus" + randomUUID().replaceAll("-", "");
    const [direct, related, deleted, description, concept, other] = Array.from(
        { length: 6 },
        () => randomUUID(),
    );
    await prisma.archive.createMany({
        data: [
            { id: direct, name: keyword, description: keyword, type: "WORK" },
            {
                id: description,
                name: "other",
                description: keyword,
                type: "WORK",
            },
            { id: related, name: "indirect", type: "SERIES" },
            { id: deleted, name: keyword, type: "WORK" },
        ],
    });
    await prisma.concept.createMany({
        data: [
            { id: concept, name: keyword },
            { id: other, name: "other", description: keyword },
        ],
    });
    for (const entityId of [
        direct,
        related,
        deleted,
        description,
        concept,
        other,
    ]) {
        await syncSearchEntity({
            id: 1n,
            processingId: randomUUID(),
            operation: "UPSERT",
            entityId,
            entityType: [concept, other].includes(entityId)
                ? "CONCEPT"
                : "ARCHIVE",
        });
    }
    await driver.executeQuery(
        `
        MATCH (root:Root {singletonKey:"ROOT"})
        CREATE (c:Concept {id:$concept}),
        (root)-[:CONTAINS]->(p:Archive {id:$related})-[:WITH]->(:Statement)-[:ABOUT_KEY]->(c),
        (p)-[:CONTAINS]->(a:Archive {id:$direct})-[:HAS_CONCEPT]->(c),
        (a)-[:WITH]->(:Statement)-[:WITH]->(c),
        (root)-[:CONTAINS {deletedAt:datetime()}]->(a),
        (root)-[:CONTAINS]->(:Archive {id:$description}),
        (root)-[:CONTAINS {deletedAt:datetime()}]->(:Archive {id:$deleted})-[:HAS_CONCEPT]->(c)
    `,
        { direct, related, deleted, description, concept },
    );
    async function search(includeConceptArchives: boolean, input = keyword) {
        const response = await globalSearchRouter.request("/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ keyword: input, includeConceptArchives }),
        });
        expect(response.status).toBe(200);
        return response.json();
    }
    expect(await search(true)).toMatchObject({
        archive: {
            returnedCount: 3,
            resultList: [
                {
                    archive: { id: direct },
                    matchList: [
                        { source: "NAME" },
                        { source: "DESCRIPTION" },
                        { source: "CONCEPT", conceptId: concept },
                    ],
                },
                {
                    archive: { id: description },
                    matchList: [{ source: "DESCRIPTION" }],
                },
                {
                    archive: { id: related },
                    matchList: [{ source: "CONCEPT", conceptId: concept }],
                },
            ],
        },
        concept: { returnedCount: 1, resultList: [{ id: concept }] },
    });
    expect(await search(true, keyword.replace("Cirro", "Cireo"))).toMatchObject(
        {
            archive: { returnedCount: 3 },
            concept: { returnedCount: 1 },
        },
    );
    expect(await search(false)).toMatchObject({
        archive: { returnedCount: 2 },
    });
    await driver.executeQuery(
        "MATCH (:Archive)-[r:CONTAINS]->(:Archive {id:$direct}) SET r.deletedAt=datetime()",
        { direct },
    );
    expect(await search(true)).toMatchObject({ archive: { returnedCount: 2 } });
    await prisma.concept.update({
        where: { id: concept },
        data: { deletedAt: new Date() },
    });
    expect(await search(true)).toMatchObject({
        archive: { returnedCount: 1 },
        concept: { returnedCount: 0 },
    });
});

test("bounds high fan-out and keeps all reasons on direct hits outside the window", async () => {
    const idList = Array.from({ length: 105 }, () => randomUUID()).sort();
    const conceptId = randomUUID();
    await driver.executeQuery(
        `MATCH (root:Root {singletonKey:"ROOT"})
        CREATE (c:Concept {id:$conceptId})
        WITH root,c UNWIND $idList AS id CREATE (root)-[:CONTAINS]->(:Archive {id:id})-[:HAS_CONCEPT]->(c)`,
        { idList, conceptId },
    );
    const rowList = await findSearchArchiveList([idList[104]], [conceptId]);
    expect(rowList.map((row) => row.id).sort()).toEqual([
        ...idList.slice(0, 100),
        idList[104],
    ]);
    expect(
        rowList.every(
            (row) => row.truncated && row.conceptIdList[0] === conceptId,
        ),
    ).toBe(true);
});

test("graph match reasons preserve the input concept ranking", async () => {
    const archiveId = randomUUID();
    const first = randomUUID();
    const second = randomUUID();
    await driver.executeQuery(
        `MATCH (root:Root {singletonKey:"ROOT"})
        CREATE (root)-[:CONTAINS]->(a:Archive {id:$archiveId}),
            (a)-[:HAS_CONCEPT]->(:Concept {id:$second}),
            (a)-[:HAS_CONCEPT]->(:Concept {id:$first})`,
        { archiveId, first, second },
    );
    for (const conceptIdList of [
        [first, second],
        [second, first],
    ]) {
        const rowList = await findSearchArchiveList([], conceptIdList);
        expect(rowList).toMatchObject([{ id: archiveId, conceptIdList }]);
    }
});
