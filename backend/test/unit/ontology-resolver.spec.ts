import neo4j from "neo4j-driver";
import { expect, test, vi } from "vitest";

import { getNeighborsStructure } from "#app/modules/ontology/ontology-resolver/neighbors/neighbors.service.js";
import { getRootStructure } from "#app/modules/ontology/ontology-resolver/root/root.service.js";

const executeQuery = vi.hoisted(() => vi.fn());
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}));
vi.mock("#app/infrastructure/database/prisma.js", () => ({ prisma: {} }));

test("requests one extra neighbor using a Neo4j integer", async () => {
    executeQuery.mockResolvedValueOnce({ records: [] });
    const result = await getNeighborsStructure({
        operation: "NEIGHBORS",
        conceptId: "concept",
        limit: 30,
        showDeleted: false,
    });

    expect(result).toEqual({
        nodeIdList: ["concept"],
        statementList: [],
        pagination: { hasNextPage: false, nextCursor: null },
    });
    expect(executeQuery.mock.lastCall?.[1].limitPlusOne).toStrictEqual(neo4j.int(31));
});

test("uses Neo4j integers for both root category offsets and limits", async () => {
    executeQuery.mockImplementation(async (_, params) => ({
        records: "skip" in params ? [] : [{ get: () => neo4j.int(0) }],
    }));
    const result = await getRootStructure({
        operation: "ROOT",
        isolated: { page: 1, pageSize: 10 },
        keyOnly: { page: 3, pageSize: 20 },
        showDeleted: false,
    });

    for (const [skip, pageSize] of [
        [0, 10],
        [40, 20],
    ]) {
        expect(executeQuery).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                skip: neo4j.int(skip),
                pageSize: neo4j.int(pageSize),
            }),
            expect.anything(),
        );
    }
    expect(result.keyOnly.pagination.pageSize).toBe(20);
});
