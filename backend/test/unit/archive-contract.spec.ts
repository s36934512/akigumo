import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { RequestSchema as attach } from "#app/modules/archive/archive-attach/attach/attach.schema.js";
import { RequestBatchSchema as detail } from "#app/modules/archive/archive-by-id/archive-by-id.schema.js";
import { RequestSchema as create } from "#app/modules/archive/archive-create/archive-create.schema.js";
import { RequestSchema as remove } from "#app/modules/archive/archive-delete/archive-delete.schema.js";
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/list-archive/list-archive.request-schema.js";
import { createArchiveQueryHash } from "#app/modules/archive/archive-query/list-archive/list-archive.cursor.js";
import { createArchiveQueryRevision } from "#app/modules/archive/archive-query/list-archive/list-archive.revision.js";
import { RequestSchema as reorder } from "#app/modules/archive/archive-reorder/archive-reorder.schema.js";
import { RequestSchema as restore } from "#app/modules/archive/archive-restore/archive-restore.schema.js";

const id = randomUUID();
const parent = { type: "ARCHIVE", archiveId: id };
const root = { type: "ROOT" };
const input = { type: "SERIES", name: "  秋雲  " };
test("creation defaults to implicit root and supports distinct explicit parents", () => {
    expect(create.parse(input)).toEqual({
        type: "SERIES",
        name: "秋雲",
        parentList: [],
    });
    const parentList = [parent, { ...parent, archiveId: randomUUID() }];
    expect(create.parse({ ...input, parentList }).parentList).toEqual(
        parentList,
    );
});
test.each([
    { type: "FILE_CONTAINER" },
    { name: "  " },
    { parentList: [parent, parent] },
    { parentList: [root, parent] },
    { parentList: [{ type: "ARCHIVE" }] },
])("rejects invalid creation %j", (change) => {
    expect(create.safeParse({ ...input, ...change }).success).toBe(false);
});
test.each([[], [id, id], ["invalid"]].map((list) => ({ list })))(
    "rejects invalid selections $list across placement commands",
    ({ list }) => {
        expect(
            attach.safeParse({ parentList: [root], childArchiveIdList: list })
                .success,
        ).toBe(false);
        expect(remove.safeParse({ parent, archiveIdList: list }).success).toBe(
            false,
        );
        expect(
            reorder.safeParse({ parent, orderedArchiveIdList: list }).success,
        ).toBe(false);
        expect(
            detail.safeParse(list.map((archiveId) => ({ archiveId }))).success,
        ).toBe(false);
    },
);
test("restore requires distinct batches and defaults to no exclusions", () => {
    const batch = { deletionId: id };
    expect(restore.parse([batch])).toEqual([
        { ...batch, excludedArchiveIdList: [] },
    ]);
    for (const value of [
        [],
        [batch, batch],
        [{ ...batch, excludedArchiveIdList: ["invalid"] }],
    ])
        expect(restore.safeParse(value).success).toBe(false);
});
test("cursor fingerprint binds every filter, projection, scope and page size but ignores type order and token", () => {
    const base = {
        type: "LIST_ARCHIVE",
        scope: root,
        archiveType: ["WORK", "SERIES"],
    };
    const hash = (change: object) =>
        createArchiveQueryHash(
            ListArchiveQuerySchema.parse({ ...base, ...change }),
        );
    expect(hash({ archiveType: ["SERIES", "WORK"], cursor: "token" })).toBe(
        hash({}),
    );
    for (const change of [
        { showDeleted: true },
        { scope: { type: "PARENT", parentId: id } },
        { archiveType: [] },
        { search: "x" },
        { include: { conceptCount: true } },
        { pageSize: 100 },
    ])
        expect(hash(change)).not.toBe(hash({}));
    for (const pageSize of [0, 101, 1.5])
        expect(() => hash({ pageSize })).toThrow();
});
test.each([null, -1, 1.2, "-1", "3.0", Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid revision %s",
    (collectionRevision) => {
        expect(() =>
            createArchiveQueryRevision({
                collectionRevision,
                archiveDataRevision: 1,
            }),
        ).toThrow("Invalid revision: collectionRevision");
    },
);

test("attach preserves multiple parents and children", () => {
    const payload = {
        parentList: [root, parent],
        childArchiveIdList: [randomUUID(), randomUUID()],
    };
    expect(attach.parse(payload)).toEqual(payload);
});

test.each([
    { parent: root },
    { parentList: [root], parent: root },
    { parentList: [] },
    { parentList: [root, root] },
    { parentList: [parent, { ...parent }] },
])("attach rejects invalid parents %j", (change) => {
    expect(
        attach.safeParse({ ...change, childArchiveIdList: [randomUUID()] })
            .success,
    ).toBe(false);
});

test("attach rejects a child matching any parent", () => {
    expect(
        attach.safeParse({
            parentList: [root, parent],
            childArchiveIdList: [randomUUID(), id],
        }).success,
    ).toBe(false);
});
