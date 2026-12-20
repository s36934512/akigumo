import { randomUUID } from "node:crypto";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ArchiveType } from "#generated/prisma/enums.js";

export const root = { type: "ROOT" } as const;
export function archiveParent(archiveId: string) {
    return { type: "ARCHIVE" as const, archiveId };
}

export async function seedArchive(name: string, type: ArchiveType = "WORK") {
    const id = randomUUID();
    const labelMap = {
        WORK: "Work",
        COLLECTION: "Collection",
        SERIES: "Series",
        FILE_CONTAINER: "FileContainer",
    };
    await prisma.archive.create({ data: { id, name, type, status: "ACTIVE" } });
    await driver.executeQuery(
        `CREATE (:Archive:${labelMap[type]} {id:$id,name:$name,_collectionRevision:1})`,
        { id, name },
    );
    return id;
}

export async function seedPlacement(
    parentId: string | null,
    childId: string,
    position: string,
    deletionId: string | null = null,
) {
    const match =
        parentId === null
            ? '(p:Root {singletonKey:"ROOT"})'
            : "(p:Archive {id:$parentId})";
    const { records } = await driver.executeQuery(
        `MATCH ${match},(a:Archive {id:$childId})
 CREATE (p)-[r:CONTAINS {position:$position}]->(a)
 SET r.deletionId=$deletionId,r.deletedAt=CASE WHEN $deletionId IS NULL THEN null ELSE datetime() END
 RETURN elementId(r)`,
        { parentId, childId, position, deletionId },
    );
    if (records.length !== 1) throw new Error("Invalid placement fixture");
}
