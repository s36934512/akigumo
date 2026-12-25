import { HTTPException } from "hono/http-exception";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

import { getArchiveParentsCypher } from "./archive-parents.cypher.js";

export async function getArchiveParentList(archiveId: string) {
    const { records } = await driver.executeQuery(
        getArchiveParentsCypher,
        { archiveId },
        { database: "neo4j" },
    );

    const parentList = records.map((record) =>
        ArchiveParentSchema.parse(record.get("parent")),
    );

    const rootList = parentList.filter((parent) => parent.type === "ROOT");
    const parentIdList = parentList.flatMap((parent) =>
        parent.type === "ARCHIVE" ? [parent.archiveId] : [],
    );

    if (!parentIdList.length) return rootList;

    const archiveList = await prisma.archive.findMany({
        where: {
            id: {
                in: parentIdList,
            },
        },
        select: {
            id: true,
            name: true,
            type: true,
        },
        orderBy: [{ name: "asc" }, { id: "asc" }],
    });

    if (archiveList.length !== parentIdList.length) {
        throw new HTTPException(503, { message: "ARCHIVE_PROJECTION_STALE" });
    }

    return [
        ...rootList,
        ...archiveList.map(({ id, name, type }) => ({
            type: "ARCHIVE" as const,
            archiveId: id,
            name,
            archiveType: type,
        })),
    ];
}
