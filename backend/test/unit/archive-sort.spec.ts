import { expect, test } from "vitest";

import {
    ArchiveListSortSchema,
    ListArchiveQuerySchema,
} from "#app/modules/archive/archive-query/list-archive/list-archive.request-schema.js";
import {
    createArchiveQueryHash,
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "#app/modules/archive/archive-query/list-archive/list-archive.cursor.js";
import { createArchiveSortPlan } from "#app/modules/archive/archive-query/list-archive/list-archive.sort-plan.js";

const query = ListArchiveQuerySchema.parse({
    type: "LIST_ARCHIVE",
    scope: { type: "ROOT" },
    sort: [
        { field: "name", direction: "desc" },
        { field: "createdAt", direction: "asc" },
    ],
});

test("defaults to ascending position and rejects duplicate or unsupported sort fields and directions", () => {
    expect(ArchiveListSortSchema.parse(undefined)).toEqual([
        { field: "position", direction: "asc" },
    ]);
    expect(
        ArchiveListSortSchema.safeParse([...query.sort, { field: "name", direction: "asc" }])
            .success,
    ).toBe(false);
    expect(ArchiveListSortSchema.safeParse([{ field: "id", direction: "asc" }]).success).toBe(
        false,
    );
    expect(
        ArchiveListSortSchema.safeParse([{ field: "position", direction: "other" }]).success,
    ).toBe(false);
});

test("uses the same mixed order and unique id boundary in both directions", () => {
    const next = createArchiveSortPlan(query.sort, "NEXT");
    const previous = createArchiveSortPlan(query.sort, "PREVIOUS");
    expect(next.orderByClause).toBe("i.name DESC, i.sourceCreatedAt ASC, i.id ASC");
    expect(previous.orderByClause).toBe("i.name ASC, i.sourceCreatedAt DESC, i.id DESC");
    for (const plan of [next, previous]) {
        expect(plan.cursorProjectionList).toEqual(["i.name", "i.sourceCreatedAt"]);
        expect(plan.cursorPredicate).toContain("i.name = $cursorValue0");
        expect(plan.cursorPredicate).toContain("i.sourceCreatedAt = datetime($cursorValue1)");
    }
    expect(next.cursorPredicate).toContain("i.name < $cursorValue0");
    expect(next.cursorPredicate).toContain("i.sourceCreatedAt > datetime($cursorValue1)");
    expect(next.cursorPredicate).toContain("i.id > $cursorId");
    expect(previous.cursorPredicate).toContain("i.name > $cursorValue0");
    expect(previous.cursorPredicate).toContain("i.sourceCreatedAt < datetime($cursorValue1)");
    expect(previous.cursorPredicate).toContain("i.id < $cursorId");
});

test("preserves null boundaries and rejects cursors after a field, direction or priority change", () => {
    const queryHash = createArchiveQueryHash(query);
    const position = {
        archiveId: "11111111-1111-4111-8111-111111111111",
        valueList: ["same", null],
    };
    const cursor = encodeArchiveCursor({
        queryHash,
        revision: { collectionRevision: "1", archiveDataRevision: "2" },
        direction: "NEXT",
        position,
        total: 8,
    });
    expect(decodeArchiveCursor(cursor, queryHash).position).toEqual(position);
    const [first, second] = query.sort;
    for (const sort of [
        [first, { ...second, field: "updatedAt" as const }],
        [first, { ...second, direction: "desc" as const }],
        [second, first],
    ]) {
        const hash = createArchiveQueryHash({ ...query, sort });
        expect(() => decodeArchiveCursor(cursor, hash)).toThrowError("CURSOR_STALE");
    }
});
