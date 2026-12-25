import { expect, test } from "vitest";

import {
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "#app/modules/archive/archive-query/list-archive/list-archive.cursor.js";

test("preserves the exact revision and page boundary through a signed cursor", () => {
    const input = {
        queryHash: "a".repeat(64),
        revision: {
            collectionRevision: "9007199254740993",
            archiveDataRevision: "1",
        },
        direction: "PREVIOUS" as const,
        position: {
            archiveId: "11111111-1111-4111-8111-111111111111",
            valueList: ["a0"],
        },
        total: 31,
    };

    const cursor = encodeArchiveCursor(input);
    expect(decodeArchiveCursor(cursor, input.queryHash)).toMatchObject(input);
});
