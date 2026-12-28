import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { ResponseSchema as orderResponse } from "#app/modules/archive/archive-order/archive-order.schema.js";
import { ResponseSchema as parentResponse } from "#app/modules/archive/archive-parents/archive-parents.schema.js";

import {
    archiveParent,
    root,
    seedArchive,
    seedPlacement,
} from "../support/archive.js";
import { useBackend } from "../support/http.js";

const { get, send, submit } = useBackend();

test("rejects invalid writes before creating a workflow", async () => {
    for (const [path, input] of [
        ["/archive/create", { name: " ", type: "WORK" }],
        ["/archive/create", { name: "file", type: "FILE_CONTAINER" }],
        ["/archive/attach", { parentList: [root], childArchiveIdList: [] }],
        ["/archive/attach", { parent: root, childArchiveIdList: [randomUUID()] }],
        ["/archive/reorder", { parent: root, orderedArchiveIdList: ["bad"] }],
        ["/archive/restore", []],
    ] as const)
        expect((await send(path, input)).status).toBe(400);
    expect(await prisma.workflowState.count()).toBe(0);
    expect(await prisma.outbox.count()).toBe(0);
});

test("creates a root work, attaches it twice without duplicating or losing either parent, and reorders one scope", async () => {
    const parentId = await seedArchive("Collection", "COLLECTION");
    const sibling = await seedArchive("Sibling");
    await seedPlacement(parentId, sibling, "a0");
    const coverId = randomUUID();
    await driver.executeQuery(
        "MATCH (p:Archive {id:$parentId}) CREATE (p)-[:COVER {position:0}]->(:Archive:FileContainer {id:$coverId})",
        { parentId, coverId },
    );
    const parent = archiveParent(parentId);
    const created = await submit("/archive/create", {
        name: "  Autumn  ",
        type: "WORK",
    });
    expect(created).toMatchObject({ status: "SUCCESS", lastError: null });
    const work = await prisma.archive.findFirstOrThrow({
        where: { name: "Autumn" },
    });
    expect(work).toMatchObject({
        type: "WORK",
        description: null,
        metadata: null,
    });
    expect(await (await send("/archive/cover", { archiveId: work.id })).json()).toMatchObject({
        coverList: [],
    });
    const childArchiveIdList = [work.id];
    for (let n = 0; n < 2; n++)
        expect(
            (await submit("/archive/attach", {
                parentList: [parent],
                childArchiveIdList,
            }))
                .status,
        ).toBe("SUCCESS");
    const response = await send("/archive/parents", { archiveId: work.id });
    expect(response.status).toBe(200);
    expect(parentResponse.parse(await response.json()).parentList).toEqual([
        root,
        { ...parent, archiveType: "COLLECTION", name: "Collection" },
    ]);
    async function readOrder() {
        const result = await send("/archive/order-list", { parent });
        expect(result.status).toBe(200);
        return orderResponse.parse(await result.json()).orderedChildIdList;
    }
    expect(await readOrder()).toEqual([sibling, work.id]);
    expect(
        (
            await submit("/archive/reorder", {
                parent,
                orderedArchiveIdList: [work.id, sibling],
            })
        ).status,
    ).toBe("SUCCESS");
    expect(await readOrder()).toEqual([work.id, sibling]);
    const cover = await driver.executeQuery(
        "MATCH (:Archive {id:$parentId})-[:COVER]->(c) RETURN c.id AS id",
        { parentId },
    );
    expect(cover.records.map((row) => row.get("id"))).toEqual([coverId]);
    expect(await prisma.archive.count()).toBe(3);
});

test("attaching an ancestor must not create a containment cycle", async () => {
    const a = await seedArchive("A", "COLLECTION");
    const b = await seedArchive("B", "COLLECTION");
    await seedPlacement(a, b, "a0");
    const outcome = await submit("/archive/attach", {
        parentList: [archiveParent(b)],
        childArchiveIdList: [a],
    });
    const { records } = await driver.executeQuery(
        "MATCH (a:Archive {id:$a})-[:CONTAINS*1..]->(a) RETURN a.id",
        { a },
    );
    expect({ cycles: records.length, status: outcome.status }).toEqual({
        cycles: 0,
        status: "FAILED",
    });
});

test("missing Archive detail follows the documented 404 response", async () => {
    expect(
        (await send("/archive/id", { archiveId: randomUUID() })).status,
    ).toBe(404);
});

test("deleting a subtree preserves the external parent's shared descendants and a prior batch", async () => {
    const a = await seedArchive("Deleted", "COLLECTION"),
        b = await seedArchive("Outside", "COLLECTION");
    const shared = await seedArchive("Shared", "SERIES"),
        leaf = await seedArchive("Leaf"),
        old = await seedArchive("Older");
    const oldBatch = randomUUID();
    await seedPlacement(null, a, "a0");
    await seedPlacement(null, b, "a1");
    await seedPlacement(a, shared, "a0");
    await seedPlacement(b, shared, "a0");
    await seedPlacement(shared, leaf, "a0");
    await seedPlacement(a, old, "a1", oldBatch);
    const outcome = await submit(
        "/archive",
        { parent: root, archiveIdList: [a] },
        "DELETE",
    );
    expect(outcome.status).toBe("SUCCESS");
    const batch = await prisma.archiveDeletion.findFirstOrThrow({
        include: { itemList: true },
    });
    expect(batch).toMatchObject({
        parentType: "ROOT",
        itemList: [{ archiveId: a, resolution: null }],
    });
    const { records } = await driver.executeQuery(
        "MATCH (p)-[r:CONTAINS]->(n) RETURN coalesce(p.id,'ROOT') AS parent,n.id AS child,r.deletionId AS batch,r.deletedAt IS NOT NULL AS deleted",
    );
    const edgeList = records.map((r) => r.toObject());
    expect(edgeList).toHaveLength(6);
    expect(edgeList).toEqual(
        expect.arrayContaining([
            { parent: "ROOT", child: a, batch: batch.id, deleted: true },
            { parent: "ROOT", child: b, batch: null, deleted: false },
            { parent: a, child: shared, batch: batch.id, deleted: true },
            { parent: b, child: shared, batch: null, deleted: false },
            { parent: shared, child: leaf, batch: null, deleted: false },
            { parent: a, child: old, batch: oldBatch, deleted: true },
        ]),
    );
});
test("partial restore reactivates only requested placements and reconciles the relational ledger", async () => {
    const a = await seedArchive("A"),
        b = await seedArchive("B"),
        other = await seedArchive("Earlier");
    const batch = await prisma.archiveDeletion.create({
        data: {
            parentType: "ROOT",
            itemList: { create: [{ archiveId: a }, { archiveId: b }] },
        },
    });
    const otherId = randomUUID();
    await seedPlacement(null, a, "a0", batch.id);
    await seedPlacement(null, b, "a1", batch.id);
    await seedPlacement(null, other, "a2", otherId);
    const outcome = await submit("/archive/restore", [
        { deletionId: batch.id, excludedArchiveIdList: [b] },
    ]);
    const { records } = await driver.executeQuery(
        "MATCH (:Root)-[r:CONTAINS]->(a) RETURN a.id AS id,r.deletionId AS batch,r.deletedAt IS NOT NULL AS deleted ORDER BY r.position",
    );
    expect(records.map((r) => r.toObject())).toEqual([
        { id: a, batch: null, deleted: false },
        { id: b, batch: batch.id, deleted: true },
        { id: other, batch: otherId, deleted: true },
    ]);
    expect.soft(outcome).toMatchObject({ status: "SUCCESS", lastError: null });
    const itemList = await prisma.archiveDeletionItem.findMany({
        where: { deletionId: batch.id },
    });
    expect(itemList.find((item) => item.archiveId === a)).toMatchObject({
        resolution: "RESTORED",
        resolvedAt: expect.any(Date),
    });
    expect(itemList.find((item) => item.archiveId === b)).toMatchObject({
        resolution: null,
        resolvedAt: null,
    });
});
test("out-of-scope exclusion leaves the entire batch deleted", async () => {
    const id = await seedArchive("A");
    const batch = await prisma.archiveDeletion.create({
        data: { parentType: "ROOT", itemList: { create: { archiveId: id } } },
    });
    await seedPlacement(null, id, "a0", batch.id);
    const outcome = await submit("/archive/restore", [
        { deletionId: batch.id, excludedArchiveIdList: [randomUUID()] },
    ]);
    expect(outcome.status).toBe("FAILED");
    const { records } = await driver.executeQuery(
        "MATCH (:Root)-[r:CONTAINS]->(:Archive {id:$id}) WHERE r.deletedAt IS NOT NULL RETURN r.deletionId AS batch",
        { id },
    );
    expect(records.map((r) => r.get("batch"))).toEqual([batch.id]);
    expect(await prisma.archiveDeletionItem.findFirst()).toMatchObject({
        archiveId: id,
        resolvedAt: null,
    });
});

test.each([
    ["WORK", "WORK"],
    ["SERIES", "COLLECTION"],
] as const)(
    "create respects the current parent picker restriction %s → %s",
    async (parentType, type) => {
        const parentId = await seedArchive("Parent", parentType);
        await seedPlacement(null, parentId, "a0");
        const outcome = await submit("/archive/create", {
            name: "Forbidden",
            type,
            parentList: [archiveParent(parentId)],
        });
        const { records } = await driver.executeQuery(
            "MATCH (:Archive {id:$parentId})-[:CONTAINS]->(n:Archive) RETURN n.id",
            { parentId },
        );
        expect(records).toHaveLength(0);
        expect(outcome.status).toBe("FAILED");
        expect(await prisma.archive.count({ where: { name: "Forbidden" } })).toBe(0);
    },
);
test("create supports a WORK shared by SERIES and COLLECTION without implicit ROOT", async () => {
    const series = await seedArchive("Series", "SERIES"),
        collection = await seedArchive("Collection", "COLLECTION");
    await seedPlacement(null, series, "a0");
    await seedPlacement(null, collection, "a1");
    const parentList = [archiveParent(series), archiveParent(collection)];
    const outcome = await submit("/archive/create", {
        name: "Shared",
        type: "WORK",
        parentList,
    });
    expect(outcome.status).toBe("SUCCESS");
    const work = await prisma.archive.findFirstOrThrow({
        where: { name: "Shared" },
    });
    const response = await send("/archive/parents", { archiveId: work.id });
    expect(parentResponse.parse(await response.json()).parentList).toEqual([
        {
            ...archiveParent(collection),
            archiveType: "COLLECTION",
            name: "Collection",
        },
        { ...archiveParent(series), archiveType: "SERIES", name: "Series" },
    ]);
});
test("reorder accepts the complete active list even with a deleted placement", async () => {
    const a = await seedArchive("A"),
        b = await seedArchive("B"),
        c = await seedArchive("C");
    await seedPlacement(null, a, "a0");
    await seedPlacement(null, b, "a1", randomUUID());
    await seedPlacement(null, c, "a2");
    const order = async () =>
        orderResponse.parse(
            await (await send("/archive/order-list", { parent: root })).json(),
        ).orderedChildIdList;
    expect(await order()).toEqual([a, c]);
    const result = await submit("/archive/reorder", {
        parent: root,
        orderedArchiveIdList: [c, a],
    });
    expect({ status: result.status, order: await order() }).toEqual({
        status: "SUCCESS",
        order: [c, a],
    });
});

test("concurrent reorders of the same snapshot commit once under the parent lock", async () => {
    const a = await seedArchive("A");
    const b = await seedArchive("B");
    const c = await seedArchive("C");
    await seedPlacement(null, a, "a0");
    await seedPlacement(null, b, "a1");
    await seedPlacement(null, c, "a2");
    const session = driver.session();
    const tx = session.beginTransaction();
    const orderList = [
        [c, a, b],
        [b, c, a],
    ];
    const workflowIdList: string[] = [];
    try {
        // Both requests pass HTTP preflight before either graph worker can write.
        await tx.run('MATCH (r:Root {singletonKey:"ROOT"}) SET r._positionLock=1');
        for (const orderedArchiveIdList of orderList) {
            const response = await send("/archive/reorder", {
                parent: root,
                expectedCollectionRevision: "1",
                orderedArchiveIdList,
            });
            expect(response.status).toBe(202);
            workflowIdList.push((await response.json()).workflowId);
        }
    } finally {
        await tx.rollback();
        await session.close();
    }
    const readStatusList = () =>
        Promise.all(
            workflowIdList.map(
                async (id) => (await (await get("/archive/reorder/" + id)).json()).status,
            ),
        );
    await expect
        .poll(async () => (await readStatusList()).sort(), {
            timeout: 15000,
            interval: 200,
        })
        .toEqual(["FAILED", "SUCCESS"]);
    const winner = (await readStatusList()).indexOf("SUCCESS");
    const order = await send("/archive/order-list", { parent: root });
    expect(await order.json()).toEqual({
        collectionRevision: "2",
        orderedChildIdList: orderList[winner],
    });
});

test("reorder commits one revision, isolates shared placements and rejects stale or foreign IDs", async () => {
    const parentId = await seedArchive("Parent", "COLLECTION");
    const otherId = await seedArchive("Other", "COLLECTION");
    const parent = archiveParent(parentId);
    const idList = await Promise.all(["A", "B", "C", "D"].map((name) => seedArchive(name)));
    const [a, b, c, d] = idList;
    for (const [index, id] of idList.entries()) {
        await seedPlacement(parentId, id, "a" + index);
        await seedPlacement(otherId, id, "a" + index);
    }
    const fileId = randomUUID();
    await driver.executeQuery(
        `
        MATCH (a:Archive {id:$a})
        CREATE (a)-[:DISPLAY_AS]->(f:File {id:$fileId})-[:NEXT]->(:File {id:$nextId}),
               (a)-[:COVER {position:0}]->(:Archive:FileContainer {id:$coverId})
    `,
        { a, fileId, nextId: randomUUID(), coverId: randomUUID() },
    );
    const readOrder = async (id: string) =>
        orderResponse.parse(
            await (await send("/archive/order-list", { parent: archiveParent(id) })).json(),
        );
    const snapshot = await readOrder(parentId);
    expect(snapshot.orderedChildIdList).toEqual(idList);
    const readPage = (cursor?: string) =>
        send("/archive/query", {
            query: {
                type: "LIST_ARCHIVE",
                scope: { type: "PARENT", parentId },
                pageSize: 2,
                cursor,
            },
        });
    const cursor = (await (await readPage()).json()).data.pagination.nextCursor;
    const input = {
        parent,
        expectedCollectionRevision: snapshot.collectionRevision,
        orderedArchiveIdList: [b, d, a, c],
    };
    const result = await submit("/archive/reorder", input);
    expect(await (await get("/archive/reorder/" + result.id)).json()).toEqual({
        status: "SUCCESS",
    });
    expect(await readOrder(parentId)).toEqual({
        collectionRevision: "2",
        orderedChildIdList: input.orderedArchiveIdList,
    });
    expect(await readOrder(otherId)).toEqual(snapshot);
    expect((await readPage(cursor)).status).toBe(409);
    const { records } = await driver.executeQuery(
        `
        MATCH (a:Archive {id:$a})-[:DISPLAY_AS]->(:File {id:$fileId})-[:NEXT]->(:File),
              (a)-[:COVER {position:0}]->(:FileContainer)
        RETURN a.id
    `,
        { a, fileId },
    );
    expect(records).toHaveLength(1);
    expect(
        (await send("/archive/reorder", { ...input, orderedArchiveIdList: idList })).status,
    ).toBe(409);
    for (const orderedArchiveIdList of [
        [a, b],
        [a, b, c, otherId],
    ]) {
        expect(
            (
                await send("/archive/reorder", {
                    parent,
                    expectedCollectionRevision: "2",
                    orderedArchiveIdList,
                })
            ).status,
        ).toBe(409);
    }
    expect(await prisma.workflowState.count()).toBe(1);
    expect((await readOrder(parentId)).orderedChildIdList).toEqual(input.orderedArchiveIdList);
});

test("a membership change invalidates an HTTP cursor, malformed input is a client error", async () => {
    const a = await seedArchive("A"),
        b = await seedArchive("B");
    await seedPlacement(null, a, "a0");
    await seedPlacement(null, b, "a1");
    const query = { type: "LIST_ARCHIVE", scope: root, pageSize: 1 };
    const read = (cursor?: string) =>
        send("/archive/query", { query: { ...query, cursor } });
    const first = await read();
    expect(first.status).toBe(200);
    const page = await first.json();
    expect(page).toMatchObject({
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [
                {
                    archive: { id: a },
                    placement: { parent: root, position: "a0" },
                },
            ],
            pagination: { total: 2, nextCursor: expect.any(String) },
        },
    });
    expect((await read("bad")).status).toBe(400);
    expect(
        (await submit("/archive/create", { name: "New", type: "WORK" })).status,
    ).toBe("SUCCESS");
    const stale = await read(page.data.pagination.nextCursor);
    expect(stale.status).toBe(409);
    expect(await stale.text()).toBe("CURSOR_STALE");
});
test("cover update persists the selected order and clearing leaves no cover", async () => {
    const archiveId = await seedArchive("Work"),
        a = await seedArchive("A", "FILE_CONTAINER"),
        b = await seedArchive("B", "FILE_CONTAINER");
    await seedPlacement(archiveId, a, "a0");
    await seedPlacement(archiveId, b, "a1");
    for (const id of [a, b]) {
        const file = await prisma.file.create({
            data: { physicalPath: import.meta.filename, mimeType: "image/png" },
        });
        await driver.executeQuery(
            "MATCH (a:Archive {id:$id}) CREATE (a)-[:CONTAINS]->(:File {id:$fileId})",
            { id, fileId: file.id },
        );
    }
    async function update(orderedContainerIdList: string[]) {
        expect(
            (
                await submit("/archive/cover/update", {
                    archiveId,
                    orderedContainerIdList,
                })
            ).status,
        ).toBe("SUCCESS");
        return (await send("/archive/cover", { archiveId })).json();
    }
    expect(await update([b, a])).toMatchObject({
        custom: true,
        coverList: [{ containerId: b }, { containerId: a }],
    });
    expect(await update([])).toMatchObject({
        custom: false,
        coverList: [],
    });
});

test("attach previews and commits the complete product once with independent positions", async () => {
    const a = await seedArchive("A", "COLLECTION");
    const b = await seedArchive("B", "SERIES");
    const x = await seedArchive("X");
    const y = await seedArchive("Y");
    for (const [i, id] of [a, b, x, y].entries()) await seedPlacement(null, id, "a" + i);
    await seedPlacement(a, x, "a5");
    const childArchiveIdList = [x, y];
    const parentList = [archiveParent(a), archiveParent(b)];
    const preview = await send("/archive/attach/candidates", {
        target: { childArchiveIdList },
        candidateIdList: [a, b, x],
    });
    expect(preview.status).toBe(200);
    expect(await preview.json()).toMatchObject({
        candidateList: expect.arrayContaining([
            { id: "ROOT", existingCount: 2 },
            { id: a, existingCount: 1 },
            { id: b, existingCount: 0 },
        ]),
    });
    const children = await send("/archive/attach/candidates", {
        target: { parent: archiveParent(b) },
        candidateIdList: [a, b, x, y],
    });
    expect(await children.json()).toEqual({
        targetNameList: ["B"],
        candidateList: expect.arrayContaining([
            { id: x, existingCount: 0 },
            { id: y, existingCount: 0 },
        ]),
    });
    for (let i = 0; i < 2; i++) {
        const state = await submit("/archive/attach", { parentList, childArchiveIdList });
        expect(state.status).toBe("SUCCESS");
        expect(await (await get("/archive/attach/" + state.id)).json()).toEqual({
            status: "SUCCESS",
        });
    }
    const { records } = await driver.executeQuery(
        `
        MATCH (p:Archive)-[r:CONTAINS]->(c) WHERE p.id IN [$a,$b]
        RETURN p.name AS name,c.name AS child,r.position AS pos,toFloat(p._collectionRevision) AS rev
        ORDER BY name,pos`,
        { a, b },
    );
    expect(records.map((r) => [...r.values()])).toEqual([
        ["A", "X", "a5", 2],
        ["A", "Y", "a6", 2],
        ["B", "X", "a0", 3],
        ["B", "Y", "a1", 3],
    ]);
});

test("attach rejects a mixed invalid batch and keeps Trash markers and revisions intact", async () => {
    const a = await seedArchive("A", "COLLECTION");
    const b = await seedArchive("B", "COLLECTION");
    const c = await seedArchive("C", "COLLECTION");
    const d = await seedArchive("D", "COLLECTION");
    const work = await seedArchive("Work");
    const series = await seedArchive("Series", "SERIES");
    const file = await seedArchive("File", "FILE_CONTAINER");
    const deletionId = randomUUID();
    await seedPlacement(a, b, "a0");
    await seedPlacement(b, c, "a0");
    await seedPlacement(d, work, "a4", deletionId);
    await seedPlacement(null, work, "a0");
    for (const [parentId, childId] of [
        [c, a],
        [series, b],
        [work, b],
        [d, work],
        [d, file],
        [d, randomUUID()],
    ]) {
        const state = await submit("/archive/attach", {
            parentList: [root, archiveParent(parentId)],
            childArchiveIdList: [series === parentId ? work : series, childId],
        });
        expect(state.status).toBe("FAILED");
    }
    const { records } = await driver.executeQuery(`MATCH (p)-[r:CONTAINS]->(c:Archive)
        RETURN count(r) AS total, collect(r.deletionId) AS markerList, max(p._collectionRevision) AS rev`);
    expect(records[0].get("markerList")).toEqual([deletionId]);
    expect(Number(records[0].get("total"))).toBe(4);
    expect(Number(records[0].get("rev"))).toBe(1);
});

test("attach serializes opposite concurrent edges and rejects a cycle across disjoint writes", async () => {
    const [a, b, c, d] = await Promise.all(
        ["A", "B", "C", "D"].map((name) => seedArchive(name, "COLLECTION")),
    );
    await seedPlacement(a, b, "a0");
    await seedPlacement(c, d, "a0");
    const resultList = await Promise.all(
        [
            [b, c],
            [d, a],
        ].map(([parentId, childId]) =>
            submit("/archive/attach", {
                parentList: [archiveParent(parentId)],
                childArchiveIdList: [childId],
            }),
        ),
    );
    expect(resultList.map((result) => result.status).sort()).toEqual(["FAILED", "SUCCESS"]);
});

test("attach handles one child with multiple parents and one parent with multiple children", async () => {
    const a = await seedArchive("A", "COLLECTION");
    const b = await seedArchive("B", "SERIES");
    const x = await seedArchive("X");
    const y = await seedArchive("Y");
    const parent = archiveParent(a);
    expect(
        (
            await submit("/archive/attach", {
                parentList: [root, parent, archiveParent(b)],
                childArchiveIdList: [x],
            })
        ).status,
    ).toBe("SUCCESS");
    expect(
        (await submit("/archive/attach", { parentList: [parent], childArchiveIdList: [x, y] }))
            .status,
    ).toBe("SUCCESS");
    const response = await send("/archive/parents", { archiveId: x });
    expect(parentResponse.parse(await response.json()).parentList).toHaveLength(3);
    const order = await send("/archive/order-list", { parent });
    expect(orderResponse.parse(await order.json()).orderedChildIdList).toEqual([x, y]);
});
