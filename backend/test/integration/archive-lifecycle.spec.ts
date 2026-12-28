import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { getArchiveCover } from "#app/modules/archive/archive-cover/archive-cover.service.js";
import { createArchive } from "#app/modules/archive/archive-create/archive-create.service.js";
import { validateArchiveChildren } from "#app/modules/archive/archive-delete/archive-delete.graph-repository.js";
import { createArchiveDeletion } from "#app/modules/archive/archive-delete/archive-delete.service.js";
import { getArchiveOrderList } from "#app/modules/archive/archive-order/archive-order.service.js";
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/list-archive/list-archive.request-schema.js";
import { ListArchiveResultSchema } from "#app/modules/archive/archive-query/list-archive/list-archive.response-schema.js";
import { listArchive } from "#app/modules/archive/archive-query/list-archive/list-archive.service.js";
import {
    restoreArchiveDeletion,
    updateArchiveDeletion,
} from "#app/modules/archive/archive-restore/archive-restore.service.js";
import {
    getTrashChildren,
    getTrashRootList,
} from "#app/modules/archive/archive-trash/archive-trash.service.js";

import {
    archiveParent,
    root,
    seedArchive,
    seedPlacement,
} from "../support/archive.js";

test.each(["WORK", "SERIES", "COLLECTION"] as const)(
    "creates %s with nullable defaults and one search intent",
    async (type) => {
        const { id } = await createArchive({ type, name: "New" });
        expect(await prisma.archive.findUnique({ where: { id } })).toEqual({
            id,
            type,
            name: "New",
            description: null,
            metadata: null,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
        });
        expect(await prisma.searchSyncOutbox.findMany()).toMatchObject([
            {
                operation: "UPSERT",
                entityType: "ARCHIVE",
                entityId: id,
                status: "PENDING",
            },
        ]);
    },
);
test("delete requires active direct children and never accepts an empty scope", async () => {
    const a = await seedArchive("A", "COLLECTION"),
        b = await seedArchive("B"),
        c = await seedArchive("C");
    await seedPlacement(null, a, "a0");
    await seedPlacement(a, b, "a1");
    await seedPlacement(a, c, "a0", randomUUID());
    expect(await validateArchiveChildren(root, [a])).toBe(true);
    expect(await validateArchiveChildren(root, [b])).toBe(false);
    expect(await validateArchiveChildren(archiveParent(a), [b])).toBe(true);
    expect(await validateArchiveChildren(archiveParent(a), [b, c])).toBe(false);
    expect(
        await validateArchiveChildren(archiveParent(randomUUID()), [c]),
    ).toBe(false);
    expect(await validateArchiveChildren(root, [])).toBe(false);
    await expect(
        createArchiveDeletion({ parent: root, archiveIdList: [] }),
    ).rejects.toThrow("empty");
    expect(await prisma.archiveDeletion.count()).toBe(0);
});
test("partial and duplicate restore only resolve selected items in the matching batch", async () => {
    const a = randomUUID(),
        b = randomUUID(),
        parent = archiveParent(randomUUID());
    const { deletionId } = await createArchiveDeletion({
        parent,
        archiveIdList: [a, b, b],
    });
    const other = await createArchiveDeletion({
        parent: root,
        archiveIdList: [a],
    });
    const command = { deletionId, excludedArchiveIdList: [b] };
    expect(
        await restoreArchiveDeletion([
            command,
            { ...command, deletionId: randomUUID() },
        ]),
    ).toEqual([{ ...command, parent }]);
    const result = {
        deletionId,
        restoredRelationshipCount: 1,
        remainingArchiveIdList: [b],
    };
    await updateArchiveDeletion([result]);
    const read = () =>
        prisma.archiveDeletionItem.findMany({
            orderBy: [{ deletionId: "asc" }, { archiveId: "asc" }],
        });
    const itemList = await read();
    expect(itemList).toHaveLength(3);
    expect(itemList).toEqual(
        expect.arrayContaining([
            expect.objectContaining({
                archiveId: a,
                deletionId,
                resolution: "RESTORED",
                resolvedAt: expect.any(Date),
            }),
            expect.objectContaining({
                archiveId: b,
                deletionId,
                resolution: null,
                resolvedAt: null,
            }),
            expect.objectContaining({
                archiveId: a,
                deletionId: other.deletionId,
                resolution: null,
                resolvedAt: null,
            }),
        ]),
    );
    await updateArchiveDeletion([result]);
    expect(await read()).toEqual(itemList);
    await updateArchiveDeletion([{ ...result, remainingArchiveIdList: [] }]);
    expect(await restoreArchiveDeletion([command])).toEqual([]);
    expect(
        await prisma.archiveDeletion.findUniqueOrThrow({
            where: { id: deletionId },
        }),
    ).toMatchObject({
        restoredAt: expect.any(Date),
        permanentlyDeletedAt: null,
    });
});
test("fully resolved deletion leaves the active trash listing", async () => {
    const { deletionId } = await createArchiveDeletion({
        parent: root,
        archiveIdList: [randomUUID()],
    });
    await updateArchiveDeletion([
        {
            deletionId,
            restoredRelationshipCount: 1,
            remainingArchiveIdList: [],
        },
    ]);
    expect(await getTrashRootList({ page: 1, pageSize: 10 })).toMatchObject({
        deletionList: [],
        pagination: { total: 0 },
    });
});
test("trash count protects a shared child and rejects traversal outside its batch", async () => {
    const a = await seedArchive("A", "COLLECTION"),
        b = await seedArchive("B"),
        c = await seedArchive("C");
    const { deletionId } = await createArchiveDeletion({
        parent: root,
        archiveIdList: [a],
    });
    await seedPlacement(null, a, "a0", deletionId);
    await seedPlacement(a, b, "a0", deletionId);
    await seedPlacement(null, b, "a1");
    await seedPlacement(a, c, "a1", randomUUID());
    expect(await getTrashRootList({ page: 1, pageSize: 10 })).toMatchObject({
        deletionList: [
            {
                id: deletionId,
                affectedArchiveCount: 1,
                selectedArchiveList: [{ archive: { id: a } }],
            },
        ],
    });
    await expect(
        getTrashChildren({
            type: "TRASH_CHILDREN",
            page: 1,
            pageSize: 1,
            parentId: c,
            deletionId,
        }),
    ).rejects.toThrow("Invalid trash parent");
});
test("trash children page includes only edges of the requested deletion", async () => {
    const a = await seedArchive("A", "COLLECTION"),
        b = await seedArchive("B"),
        c = await seedArchive("C");
    const { deletionId } = await createArchiveDeletion({
        parent: root,
        archiveIdList: [a],
    });
    await seedPlacement(null, a, "a0", deletionId);
    await seedPlacement(a, b, "a0", deletionId);
    await seedPlacement(a, c, "a1", randomUUID());
    expect(
        await getTrashChildren({
            type: "TRASH_CHILDREN",
            page: 1,
            pageSize: 1,
            parentId: a,
            deletionId,
        }),
    ).toMatchObject({
        archiveList: [{ archive: { id: b } }],
        pagination: { total: 1, hasNextPage: false },
    });
});
test("collection sort does not reorder internal preview files or change the cover", async () => {
    const collection = await seedArchive("C", "COLLECTION"),
        work = await seedArchive("Z"),
        other = await seedArchive("A");
    const first = await seedArchive("Z.png", "FILE_CONTAINER"),
        second = await seedArchive("A.png", "FILE_CONTAINER");
    await seedPlacement(collection, work, "a0");
    await seedPlacement(collection, other, "a1");
    await seedPlacement(work, first, "a0");
    await seedPlacement(work, second, "a1");
    const fileList = [first, second].map((container) => ({
        container,
        id: randomUUID(),
    }));
    await prisma.file.createMany({
        data: fileList.map(({ id }) => ({
            id,
            mimeType: "image/png",
            physicalPath: import.meta.filename,
        })),
    });
    await driver.executeQuery(
        "UNWIND $fileList AS row MATCH (n:Archive {id:row.container}) CREATE (n)-[:CONTAINS]->(f:File {id:row.id}), (n)-[:DISPLAY_AS]->(f)",
        { fileList },
    );
    expect((await getArchiveCover(collection)).coverList).toEqual([]);
    await driver.executeQuery(
        "MATCH (c:Archive {id:$collection}), (image:FileContainer {id:$second}) CREATE (c)-[:COVER {position:0}]->(image)",
        { collection, second },
    );
    const query = (parentId: string, sort?: unknown) =>
        listArchive(
            ListArchiveQuerySchema.parse({
                type: "LIST_ARCHIVE",
                scope: { type: "PARENT", parentId },
                sort,
                include: { currentFile: true },
            }),
        );
    async function verifyPreview() {
        const page = ListArchiveResultSchema.parse(await query(work));
        expect(page.archiveList.map((item) => item.currentFileId)).toEqual(
            fileList.map((item) => item.id),
        );
        expect((await getArchiveCover(collection)).coverList).toEqual([
            { containerId: second, name: "A.png", fileId: fileList[1].id },
        ]);
    }
    await verifyPreview();
    const sorted = await query(collection, [
        { field: "name", direction: "asc" },
    ]);
    expect(sorted.archiveList.map((item) => item.archive.id)).toEqual([
        other,
        work,
    ]);
    expect(
        await getArchiveOrderList({ parent: archiveParent(collection) }),
    ).toEqual({
        collectionRevision: "1",
        orderedChildIdList: [work, other],
    });
    await verifyPreview();
});
