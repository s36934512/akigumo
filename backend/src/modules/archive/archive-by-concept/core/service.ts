import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

import { query } from "./cypher.js";

export async function getArchiveByConcept(conceptId: string) {
    const { records } = await driver.executeQuery(
        query,
        { conceptId },
        { database: "neo4j" },
    );

    const archiveIdList = z
        .uuid()
        .array()
        .parse(records[0]?.get("archiveList") ?? []);

    const archiveList = await prisma.archive.findMany({
        where: {
            id: {
                in: archiveIdList,
            },
        },
        select: {
            id: true,
            name: true,
            type: true,
        },
    });

    const archiveMap = new Map(
        archiveList.map((archive) => [archive.id, archive]),
    );

    return archiveIdList.flatMap((id) => {
        const archive = archiveMap.get(id);
        return archive ? [archive] : [];
    });
}
