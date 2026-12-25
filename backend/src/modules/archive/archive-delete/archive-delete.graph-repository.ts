import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import type { ArchiveParent } from "#app/modules/archive/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import {
    validateArchiveChildrenCypher,
    validateRootChildrenCypher,
} from "./archive-delete.cypher.js";

const ArchiveChildrenValidationSchema = z.object({
    requestedCount: z.int(),
    matchedCount: z.int(),
});

export async function validateArchiveChildren(
    parent: ArchiveParent,
    archiveIdList: string[],
): Promise<boolean> {
    const uniqueArchiveIdList = uniqueArray(archiveIdList);

    if (uniqueArchiveIdList.length === 0) {
        return false;
    }

    const isRoot = parent.type === "ROOT";

    const result = await driver.executeQuery(
        isRoot ? validateRootChildrenCypher : validateArchiveChildrenCypher,
        {
            ...(isRoot ? {} : { parentArchiveId: parent.archiveId }),
            archiveIdList: uniqueArchiveIdList,
        },
        { database: "neo4j" },
    );

    const record = result.records[0];

    if (!record) {
        return false;
    }

    const validation = ArchiveChildrenValidationSchema.parse({
        requestedCount: normalizeNeo4jInteger(record.get("requestedCount")),
        matchedCount: normalizeNeo4jInteger(record.get("matchedCount")),
    });

    return (
        validation.requestedCount === uniqueArchiveIdList.length &&
        validation.matchedCount === uniqueArchiveIdList.length
    );
}
