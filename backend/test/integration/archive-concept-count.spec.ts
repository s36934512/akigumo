import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/list-archive/list-archive.request-schema.js";
import { findArchiveStructure } from "#app/modules/archive/archive-query/list-archive/list-archive.graph-repository.js";

test("archive rows include conceptCount only when requested", async () => {
    const parentId = randomUUID();
    await driver.executeQuery(
        `MERGE (:Root {singletonKey: "ROOT"})
         CREATE (:Archive {id: $parentId})-[:CONTAINS {position: "a"}]->
                (:Archive {id: $archiveId})-[:HAS_CONCEPT]->(:Concept {id: $conceptId})`,
        { parentId, archiveId: randomUUID(), conceptId: randomUUID() },
    );
    const query = ListArchiveQuerySchema.parse({
        type: "LIST_ARCHIVE",
        scope: { type: "PARENT", parentId },
    });
    const input = {
        ...query,
        direction: "NEXT" as const,
        cursorPosition: null,
        includeTotal: true,
    };
    const defaultPage = await findArchiveStructure(input);
    assert.equal(defaultPage.archiveList.length, 1);
    assert.equal(
        Object.hasOwn(defaultPage.archiveList[0], "conceptCount"),
        false,
    );

    const countPage = await findArchiveStructure({
        ...input,
        include: { ...query.include, conceptCount: true },
    });
    assert.equal(countPage.archiveList[0].conceptCount, 1);
});
