import { beforeEach, expect, test, vi } from "vitest";

import { archiveParentsRouter } from "#app/modules/archive/archive-parents/archive-parents.handler.js";
import type { ArchiveParent } from "#app/modules/archive/schema/index.js";

const { executeQuery, findMany } = vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}));
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}));
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { archive: { findMany } },
}));

const archiveId = "10000000-0000-4000-8000-000000000001";
const firstId = "20000000-0000-4000-8000-000000000002";
const secondId = "30000000-0000-4000-8000-000000000003";
const root = { type: "ROOT" } as const;

function requestParents(id = archiveId) {
    return archiveParentsRouter.request("/archive/parents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archiveId: id }),
    });
}

function mockParentList(parentList: ArchiveParent[]) {
    executeQuery.mockResolvedValue({
        records: parentList.map((parent) => ({
            get: (field: string) => (field === "parent" ? parent : undefined),
        })),
    });
}

beforeEach(() => {
    vi.resetAllMocks();
});

test("rejects an invalid archive ID before querying the graph", async () => {
    expect((await requestParents("invalid")).status).toBe(400);
    expect(executeQuery).not.toHaveBeenCalled();
});

test("returns empty and ROOT-only memberships without requesting archive data", async () => {
    for (const parentList of [[], [root]]) {
        mockParentList(parentList);
        const response = await requestParents();
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ parentList });
    }
    expect(findMany).not.toHaveBeenCalled();
});

test("hydrates all Archive parents in one read and keeps ROOT first", async () => {
    mockParentList([
        { type: "ARCHIVE", archiveId: secondId },
        root,
        { type: "ARCHIVE", archiveId: firstId },
    ]);
    findMany.mockResolvedValue([
        { id: firstId, name: "A", type: "SERIES" },
        { id: secondId, name: "B", type: "COLLECTION" },
    ]);

    const response = await requestParents();
    expect(response.status).toBe(200);
    expect(executeQuery).toHaveBeenCalledExactlyOnceWith(
        expect.any(String),
        { archiveId },
        { database: "neo4j" },
    );
    expect(findMany).toHaveBeenCalledExactlyOnceWith({
        where: { id: { in: [secondId, firstId] } },
        select: { id: true, name: true, type: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    expect(await response.json()).toEqual({
        parentList: [
            root,
            {
                type: "ARCHIVE",
                archiveId: firstId,
                name: "A",
                archiveType: "SERIES",
            },
            {
                type: "ARCHIVE",
                archiveId: secondId,
                name: "B",
                archiveType: "COLLECTION",
            },
        ],
    });
});

test("reports a stale projection instead of returning a partial list", async () => {
    mockParentList([root, { type: "ARCHIVE", archiveId: firstId }]);
    findMany.mockResolvedValue([]);
    const response = await requestParents();
    expect(response.status).toBe(503);
    expect(await response.text()).toBe("ARCHIVE_PROJECTION_STALE");
});
