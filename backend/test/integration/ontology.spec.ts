import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { deleteConceptList } from "#app/modules/ontology/ontology-delete/ontology-delete.service.js";
import { updateConceptList } from "#app/modules/ontology/ontology-editor/ontology-editor.service.js";
import { ListConceptQuerySchema } from "#app/modules/ontology/ontology-query/list-concept/list-concept.schema.js";
import { listConcept } from "#app/modules/ontology/ontology-query/list-concept/list-concept.service.js";
import { createConceptBatch } from "#app/modules/ontology/ontology-registry/ontology-registry.service.js";
import { ResponseSchema } from "#app/modules/ontology/ontology-relationship/ontology-relationship.schema.js";
import { ontologyRelationshipProcessor } from "#app/modules/ontology/ontology-relationship/ontology-relationship.processor.js";
import { getNeighborsStructure } from "#app/modules/ontology/ontology-resolver/neighbors/neighbors.service.js";
import { getRootStructure } from "#app/modules/ontology/ontology-resolver/root/root.service.js";

import { seedArchive } from "../support/archive.js";

test("concurrent registration of the same name produces one entity and one search task", async () => {
    const input = [{ name: "Cloud", metadata: { rank: 1 } }];
    const idList = (
        await Promise.all([
            createConceptBatch(input),
            createConceptBatch(input),
        ])
    ).flat();
    expect(idList).toHaveLength(1);
    expect(await prisma.concept.findMany()).toMatchObject([
        { id: idList[0], name: "Cloud", metadata: { rank: 1 } },
    ]);
    expect(await prisma.searchSyncOutbox.findMany()).toMatchObject([
        { entityType: "CONCEPT", entityId: idList[0], operation: "UPSERT" },
    ]);
});
test("missing batch edit target rolls back peer edits and search intents", async () => {
    const [id] = await createConceptBatch([{ name: "Original" }]);
    await expect(
        updateConceptList([
            { id, name: "Changed" },
            { id: randomUUID(), name: "Missing" },
        ]),
    ).rejects.toMatchObject({ code: "P2025" });
    expect(await prisma.concept.findUnique({ where: { id } })).toMatchObject({
        name: "Original",
    });
    expect(await prisma.searchSyncOutbox.count()).toBe(1);
});
test("soft delete is idempotent, search is insensitive and deleted rows are opt-in", async () => {
    const [id] = await createConceptBatch([{ name: "Sky" }]);
    await updateConceptList([{ id, name: "Cloudy", metadata: null }]);
    await createConceptBatch([{ name: "Cloud" }, { name: "Rain" }]);
    const query = (showDeleted = false, page = 1) =>
        listConcept(
            ListConceptQuerySchema.parse({
                search: "  cLoUd  ",
                pageSize: 1,
                page,
                showDeleted,
            }),
        );
    expect(await query()).toMatchObject({
        conceptList: [{ name: "Cloud" }],
        pagination: { total: 2, hasNextPage: true },
    });
    expect(await deleteConceptList([id])).toEqual([id]);
    expect(await deleteConceptList([id])).toEqual([]);
    expect((await query(false, 2)).conceptList).toEqual([]);
    expect(await query(true, 2)).toMatchObject({
        conceptList: [{ id, deletedAt: expect.any(Date) }],
        pagination: { total: 2, hasNextPage: false },
    });
    expect(
        await prisma.searchSyncOutbox.findMany({
            where: { entityId: id },
            orderBy: { id: "asc" },
        }),
    ).toMatchObject([
        { operation: "UPSERT" },
        { operation: "UPSERT" },
        { operation: "DELETE" },
    ]);
});
async function seedStatement() {
    const [subject, key, value, isolated] = Array.from({ length: 4 }, () =>
        randomUUID(),
    );
    const archive = await seedArchive("Attached");
    await prisma.concept.createMany({
        data: [subject, key, value, isolated].map((id) => ({ id, name: id })),
    });
    await driver.executeQuery(
        `MATCH (a:Archive {id:$archive})
 CREATE (s:Concept {id:$subject}),(v:Concept {id:$value}),(k:Concept {id:$key}),(:Concept {id:$isolated}),
 (s)-[:WITH]->(p:Statement {id:"2-0",type:"PAIR"})-[:WITH]->(v),(p)-[:ABOUT_KEY]->(k),
 (s)-[:WITH]->(:Statement {id:"10-1-2",type:"LINK"})-[:WITH]->(v),
 (s)-[:WITH]->(:Statement:Delete {id:"3",type:"LINK"})-[:WITH]->(v),
 (a)-[:HAS_CONCEPT {source:"manual"}]->(v)`,
        { archive, subject, key, value, isolated },
    );
    return { subject, key, value, isolated, archive };
}
test("numeric neighbor cursor traverses 2 before 10 and filters deleted statements", async () => {
    const { subject, key, value } = await seedStatement();
    const input = {
        operation: "NEIGHBORS" as const,
        conceptId: subject,
        limit: 1,
        showDeleted: false,
    };
    const first = await getNeighborsStructure(input);
    expect(first.pagination).toEqual({ nextCursor: "2-0", hasNextPage: true });
    expect(first.statementList).toHaveLength(1);
    expect(first.statementList[0].participantList).toEqual(
        expect.arrayContaining([
            { conceptId: subject, role: "SUBJECT" },
            { conceptId: key, role: "KEY" },
            { conceptId: value, role: "VALUE" },
        ]),
    );
    const next = await getNeighborsStructure({ ...input, cursor: "2-0" });
    expect(next).toMatchObject({
        statementList: [{ statementId: "10-1-2" }],
        pagination: { hasNextPage: false, nextCursor: null },
    });
    expect(
        (
            await getNeighborsStructure({
                ...input,
                cursor: "2-0",
                showDeleted: true,
            })
        ).pagination.nextCursor,
    ).toBe("3");
    await expect(
        getNeighborsStructure({ ...input, cursor: "2--1" }),
    ).rejects.toThrow("Invalid statement cursor");
    await expect(
        getNeighborsStructure({ ...input, cursor: "9007199254740993" }),
    ).rejects.toThrow("safe integer");
});
test("root categories separate isolated and key-only concepts", async () => {
    const { isolated, key } = await seedStatement();
    const page = { page: 1, pageSize: 10 };
    expect(
        await getRootStructure({
            operation: "ROOT",
            isolated: page,
            keyOnly: page,
            showDeleted: false,
        }),
    ).toMatchObject({
        isolated: { nodeList: [{ id: isolated }], pagination: { total: 1 } },
        keyOnly: { nodeList: [{ id: key }], pagination: { total: 1 } },
    });
});
test("relationship response hydrates key, subject, value and direct Archive with relationship properties", async () => {
    const { subject, key, value, archive } = await seedStatement();
    const result = ResponseSchema.parse(
        await ontologyRelationshipProcessor({ conceptId: value }),
    );
    expect(result.archiveList.map((a) => a.id)).toEqual([archive]);
    expect(result.conceptList.map((c) => c.id).sort()).toEqual(
        [subject, key, value].sort(),
    );
    expect(result.statementList).toContainEqual(
        expect.objectContaining({
            type: "PAIR",
            keyConceptId: key,
            subject: { entityType: "CONCEPT", id: subject },
            valueList: [{ entityType: "CONCEPT", id: value }],
        }),
    );
    expect(result.relationshipList).toMatchObject([
        {
            type: "HAS_CONCEPT",
            source: { id: archive, entityType: "ARCHIVE" },
            target: { id: value, entityType: "CONCEPT" },
            propertyMap: { source: "manual" },
        },
    ]);
});
