import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ManagedTransaction } from "neo4j-driver";
import { test, vi } from "vitest";
import type { Prisma } from "#app/generated/prisma/client.js";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import {
    type ListArchiveQuery,
    ListArchiveQuerySchema,
} from "#app/modules/archive/archive-query/list-archive/list-archive.request-schema.js";
import {
    createArchiveQueryHash,
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "#app/modules/archive/archive-query/list-archive/list-archive.cursor.js";
import { listArchive } from "#app/modules/archive/archive-query/list-archive/list-archive.service.js";

test("bidirectional Archive pagination in a rolled-back Neo4j transaction", async ({
    onTestFinished,
}) => {
    const session = driver.session({ database: "neo4j" });
    const tx = session.beginTransaction();
    onTestFinished(async () => {
        await tx.rollback();
        await session.close();
    });
    const parentId = randomUUID();
    const idList = Array.from({ length: 5 }, () => randomUUID()).sort();
    const modelList = idList.map(
        (id, index) =>
            ({
                id,
                name: ["B", "A", "A", "C", "D"][index],
                description: null,
                type: "WORK",
                metadata: { index },
                createdAt: new Date(),
                updatedAt: new Date(),
            }) satisfies Prisma.ArchiveCreateManyInput,
    );
    await tx.run(
        `MERGE (:Root {singletonKey:"ROOT"})
 CREATE (p:Archive {id:$parentId,_collectionRevision:9007199254740993})
 WITH p UNWIND $rowList AS row
 CREATE (i:Archive:Work {id:row.id,name:row.name,sourceCreatedAt:datetime(row.created),sourceUpdatedAt:datetime(row.updated)})
 CREATE (p)-[:CONTAINS {position:row.position}]->(i)
 FOREACH (_ IN CASE WHEN row.name = "B" THEN [1] ELSE [] END |
 CREATE (p)-[:CONTAINS {position:"z"}]->(i))`,
        {
            parentId,
            rowList: modelList.map(({ id, name }, index) => ({
                id,
                name,
                position: index < 3 ? "a" : "b",
                created: `2026-01-01T00:00:00.00000000${5 - index}Z`,
                updated: `2026-01-01T00:00:00.00000000${index}Z`,
            })),
        },
    );
    await prisma.archive.createMany({ data: [...modelList].reverse() });
    const queryList: string[] = [];
    let simulateWrite = false;
    // Route reads through the rollback transaction to insert a write precisely
    // between the page query and the second revision check. All Cypher runs.
    const driverSession = driver.session.bind(driver);
    let pendingWrite: Promise<unknown> | undefined;
    const managed = ManagedTransaction.fromTransaction(tx);
    vi.spyOn(managed, "run").mockImplementation((query, param) => {
        const cypher =
            typeof query === "object" && "text" in query
                ? query.text
                : String(query);
        queryList.push(cypher);
        const result = tx.run(query, param);
        if (simulateWrite && cypher.includes("RETURN total, archiveList")) {
            pendingWrite = Promise.resolve(
                tx.run(
                    "MATCH (p:Archive {id:$parentId}) SET p._collectionRevision=p._collectionRevision+1",
                    { parentId },
                ),
            );
        }
        return result;
    });
    vi.spyOn(driver, "session").mockImplementation(() => {
        const scopedSession = driverSession();
        scopedSession.executeRead = async (read) => read(managed);
        return scopedSession;
    });
    const query = ListArchiveQuerySchema.parse({
        type: "LIST_ARCHIVE",
        scope: { type: "PARENT", parentId },
        pageSize: 2,
        include: { currentFile: true, conceptList: true, conceptCount: true },
    });
    const read = (
        cursor: string | null = null,
        params: Partial<ListArchiveQuery> = {},
    ) => listArchive({ ...query, cursor, ...params });
    function checkPage(
        page: Awaited<ReturnType<typeof read>>,
        indexList: readonly number[],
        previous: boolean,
        next: boolean,
    ) {
        assert.deepEqual(
            page.archiveList.map((item) => item.archive.id),
            indexList.map((index) => idList[index]),
        );
        assert.equal(page.pagination.hasPreviousPage, previous);
        assert.equal(page.pagination.hasNextPage, next);
        assert.equal(!!page.pagination.previousCursor, previous);
        assert.equal(!!page.pagination.nextCursor, next);
    }
    const first = await read();
    checkPage(first, [0, 1], false, true);
    assert.deepEqual(
        first.archiveList.map(({ archive }) => archive.metadata),
        [{ index: 0 }, { index: 1 }],
    );
    const token = first.pagination.nextCursor;
    assert.ok(token);
    const hash = createArchiveQueryHash(query);
    const payload = decodeArchiveCursor(token, hash);
    assert.equal(payload.revision.collectionRevision, "9007199254740993");
    const second = await read(token);
    const last = await read(second.pagination.nextCursor);
    checkPage(last, [4], true, false);
    const back = await read(last.pagination.previousCursor);
    checkPage(back, [2, 3], true, true);
    const start = await read(back.pagination.previousCursor);
    checkPage(start, [0, 1], false, true);
    checkPage(await read(start.pagination.nextCursor), [2, 3], true, true);
    assert.equal(
        queryList.filter((q) => q.includes("count(DISTINCT")).length,
        1,
    );
    for (const page of [first, second, last, back, start])
        assert.equal(page.pagination.total, 5);
    for (const [search, indexList] of [
        ["Z", []],
        ["B", [0]],
        ["a", [1, 2]],
    ] as const) {
        const page = await read(null, { search });
        checkPage(page, indexList, false, false);
        assert.equal(page.pagination.total, indexList.length);
    }
    async function checkTraversal(
        sort: ListArchiveQuery["sort"],
        expected: number[],
    ) {
        let page = await read(null, { sort, pageSize: 1 });
        for (const index of expected) {
            checkPage(
                page,
                [index],
                index !== expected[0],
                index !== expected.at(-1),
            );
            assert.equal(page.pagination.total, expected.length);
            if (page.pagination.nextCursor)
                page = await read(page.pagination.nextCursor, {
                    sort,
                    pageSize: 1,
                });
        }
        for (const index of expected.slice(0, -1).reverse()) {
            page = await read(page.pagination.previousCursor, {
                sort,
                pageSize: 1,
            });
            checkPage(page, [index], index !== expected[0], true);
        }
    }
    const positionAsc: ListArchiveQuery["sort"][number] = {
        field: "position",
        direction: "asc",
    };
    const nameDesc: ListArchiveQuery["sort"][number] = {
        field: "name",
        direction: "desc",
    };
    for (const [sort, expected] of [
        [
            [positionAsc, nameDesc],
            [0, 1, 2, 4, 3],
        ],
        [
            [nameDesc, positionAsc],
            [4, 3, 0, 1, 2],
        ],
        [[{ field: "position", direction: "desc" }], [3, 4, 0, 1, 2]],
        [[{ field: "name", direction: "asc" }], [1, 2, 0, 3, 4]],
        [[{ field: "createdAt", direction: "asc" }], [4, 3, 2, 1, 0]],
        [[{ field: "updatedAt", direction: "desc" }], [4, 3, 2, 1, 0]],
    ] satisfies [ListArchiveQuery["sort"], number[]][]) {
        await checkTraversal(sort, expected);
    }
    const stale = { status: 409, message: "CURSOR_STALE" };
    const mixed = { sort: [positionAsc, nameDesc] };
    const mixedToken = (await read(null, mixed)).pagination.nextCursor;
    assert.ok(mixedToken);
    const mixedPayload = decodeArchiveCursor(
        mixedToken,
        createArchiveQueryHash({ ...query, ...mixed }),
    );
    assert.deepEqual(mixedPayload.position, {
        archiveId: idList[1],
        valueList: ["a", "A"],
    });
    const mixedMiddle = await read(mixedToken, mixed);
    checkPage(mixedMiddle, [2, 4], true, true);
    const mixedLast = await read(mixedMiddle.pagination.nextCursor, mixed);
    checkPage(mixedLast, [3], true, false);
    const mixedBack = await read(mixedLast.pagination.previousCursor, mixed);
    checkPage(mixedBack, [2, 4], true, true);
    checkPage(
        await read(mixedBack.pagination.previousCursor, mixed),
        [0, 1],
        false,
        true,
    );
    await assert.rejects(
        read(mixedToken, { sort: [nameDesc, positionAsc] }),
        stale,
    );
    await assert.rejects(
        read(mixedToken, {
            sort: [positionAsc, { ...nameDesc, direction: "asc" }],
        }),
        stale,
    );
    await assert.rejects(read(`${token}x`), { status: 400 });
    await assert.rejects(read(""), { status: 400 });
    await assert.rejects(read(token, { search: "A" }), stale);
    await assert.rejects(
        read(
            encodeArchiveCursor({
                ...payload,
                position: { ...payload.position, valueList: [null] },
            }),
        ),
        { status: 400, message: "INVALID_CURSOR" },
    );
    await assert.rejects(
        read(
            encodeArchiveCursor({
                ...payload,
                position: { ...payload.position, valueList: [] },
            }),
        ),
        { status: 400 },
    );
    const clock = vi.spyOn(Date, "now").mockReturnValue(payload.expiresAt);
    await assert.rejects(read(token), stale);
    clock.mockRestore();
    await assert.rejects(
        read(
            encodeArchiveCursor({
                ...payload,
                revision: { ...payload.revision, archiveDataRevision: "0" },
            }),
        ),
        stale,
    );
    const rootSearch = randomUUID();
    await tx.run(
        `MATCH (root:Root {singletonKey:"ROOT"}), (i:Archive {id:$id})
        SET i.name=$rootSearch
        CREATE (root)-[:CONTAINS {position:"a",deletedAt:datetime()}]->(i)`,
        { id: idList[0], rootSearch },
    );
    const rootQuery: Partial<ListArchiveQuery> = {
        scope: { type: "ROOT" },
        search: rootSearch,
        archiveType: ["WORK"],
    };
    checkPage(await read(null, rootQuery), [], false, false);
    const deletedPage = await read(null, { ...rootQuery, showDeleted: true });
    checkPage(deletedPage, [0], false, false);
    assert.ok(deletedPage.archiveList[0].placement.deletedAt instanceof Date);
    await prisma.archive.delete({ where: { id: idList[2] } });
    await assert.rejects(read(token), {
        status: 503,
        message: "ARCHIVE_PROJECTION_STALE",
    });
    await prisma.archive.create({ data: modelList[2] });
    simulateWrite = true;
    await assert.rejects(read(), stale);
    await pendingWrite;
    simulateWrite = false;
    await assert.rejects(read(token), stale);

    // A projection update bumps the global revision even when membership is unchanged.
    const currentToken = (await read(null, mixed)).pagination.nextCursor;
    await tx.run(
        `MATCH (root:Root {singletonKey:"ROOT"})
         SET root._archiveDataRevision = coalesce(root._archiveDataRevision, 1) + 1
         WITH root MATCH (i:Archive) WHERE i.id IN $idList
         SET i.name = CASE WHEN i.id = $first THEN "B" ELSE i.name END,
             i.sourceUpdatedAt = null,
             i.sourceCreatedAt = CASE WHEN i.id IN $missing THEN null ELSE i.sourceCreatedAt END`,
        { idList, first: idList[0], missing: idList.slice(0, 3) },
    );
    await assert.rejects(read(currentToken, mixed), stale);
    // updatedAt falls back to createdAt. When both are missing, ties continue by name then id.
    const updatedAsc: ListArchiveQuery["sort"][number] = {
        field: "updatedAt",
        direction: "asc",
    };
    await checkTraversal([updatedAsc, nameDesc], [4, 3, 0, 1, 2]);
    await checkTraversal(
        [{ ...updatedAsc, direction: "desc" }, nameDesc],
        [0, 1, 2, 3, 4],
    );
    await checkTraversal(
        [
            positionAsc,
            { field: "createdAt", direction: "asc" },
            nameDesc,
            updatedAsc,
        ],
        [0, 1, 2, 4, 3],
    );
    await tx.run("MATCH (i:Archive) WHERE i.id IN $missing REMOVE i.name", {
        missing: [idList[1], idList[2]],
    });
    await checkTraversal([nameDesc, positionAsc], [1, 2, 4, 3, 0]);
});
