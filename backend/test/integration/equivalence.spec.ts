import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import type { Prisma } from "#app/generated/prisma/client.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { getArchiveByConcept } from "#app/modules/archive/archive-by-concept/archive-by-concept.service.js";
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/list-archive/list-archive.request-schema.js";
import { listArchive } from "#app/modules/archive/archive-query/list-archive/list-archive.service.js";
import {
    getEquivalence,
    resolveEquivalentConceptIdList,
} from "#app/modules/ontology/ontology-equivalence/read/read.service.js";
import { getNeighborsStructure } from "#app/modules/ontology/ontology-resolver/neighbors/neighbors.service.js";

test("expands each condition before filtering, counting and paging", async () => {
    const [a, b, c, d, e, x, y, z, g] = Array.from({ length: 9 }, () =>
        randomUUID(),
    );
    await prisma.concept.createMany({
        data: [a, b, c, d, e].map((id) => ({ id, name: id })),
    });
    await prisma.archive.createMany({
        data: [x, y, z].map((id) => ({
            id,
            name: id,
            type: "WORK",
        } satisfies Prisma.ArchiveCreateManyInput)),
    });
    await driver.executeQuery(
        `
MERGE (root:Root {singletonKey:"ROOT"})
CREATE (a:Concept {id:$a})-[:EQUIVALENT_TO]->(b:Concept {id:$b})-[:EQUIVALENT_TO]->(c:Concept {id:$c}),
(d:Concept {id:$d}), (e:Concept {id:$e}), (g:EquivalenceGroup {id:$g}),
(a)-[:MEMBER_OF]->(g),(b)-[:MEMBER_OF]->(g),(c)-[:MEMBER_OF]->(g),
(root)-[:CONTAINS {position:"a"}]->(x:Archive:Work {id:$x}),
(root)-[:CONTAINS {position:"b"}]->(y:Archive:Work {id:$y}),
(root)-[:CONTAINS {position:"c"}]->(z:Archive:Work {id:$z}),
(x)-[:HAS_CONCEPT]->(c),(x)-[:HAS_CONCEPT]->(b),(x)-[:HAS_CONCEPT]->(d),
(y)-[:HAS_CONCEPT]->(b),(y)-[:HAS_CONCEPT]->(d),
(z)-[:HAS_CONCEPT]->(b),(z)-[:HAS_CONCEPT]->(e),
(b)-[:WITH]->(s:Statement {id:"1",type:"TEST"})-[:WITH]->(d),(s)-[:ABOUT_KEY]->(c),
(d)-[:WITH]->(:Statement {id:"2",type:"TEST"})-[:WITH]->(c)
`,
        { a, b, c, d, e, x, y, z, g },
    );
    expect(await resolveEquivalentConceptIdList([a, b, a])).toEqual(
        [a, b, c].sort(),
    );
    expect((await getEquivalence(a)).memberList).toEqual(
        expect.arrayContaining([
            expect.objectContaining({ id: b, direct: true }),
            expect.objectContaining({ id: c, direct: false }),
        ]),
    );
    expect(
        await getArchiveByConcept({ conceptId: a, showDeleted: false }),
    ).toHaveLength(0);
    expect(
        await getArchiveByConcept({
            conceptId: a,
            showDeleted: false,
            includeEquivalent: true,
        }),
    ).toHaveLength(3);
    const query = ListArchiveQuerySchema.parse({
        type: "LIST_ARCHIVE",
        scope: { type: "ROOT" },
        pageSize: 1,
        includeEquivalent: true,
        conceptFilter: { and: [a, d], or: [a, e], not: [e] },
    });
    const first = await listArchive(query);
    expect(first.pagination.total).toBe(2);
    expect(first.archiveList[0].archive.id).toBe(x);
    const next = { ...query, cursor: first.pagination.nextCursor };
    expect((await listArchive(next)).archiveList[0].archive.id).toBe(y);
    const input = {
        operation: "NEIGHBORS" as const,
        conceptId: a,
        includeEquivalent: true,
        showDeleted: false,
        limit: 1,
    };
    const page = await getNeighborsStructure(input);
    expect(page.statementList[0].participantList).toContainEqual({
        conceptId: c,
        role: "KEY",
    });
    expect(page.pagination.nextCursor).toBeTruthy();
    await driver.executeQuery(
        "MATCH (:Concept {id:$a})-[r:MEMBER_OF|EQUIVALENT_TO]->() DELETE r",
        { a },
    );
    await expect(listArchive(next)).rejects.toThrow(/CURSOR/);
    await expect(
        getNeighborsStructure({
            ...input,
            cursor: page.pagination.nextCursor ?? "",
        }),
    ).rejects.toThrow(/CURSOR/);
});
