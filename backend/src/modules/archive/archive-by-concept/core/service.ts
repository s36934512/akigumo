import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { resolveEquivalentConceptIdList } from "#app/modules/ontology/ontology-equivalence/core/service.js";

import type { ArchiveByConcept } from "../api/schema.js";
import { query } from "./cypher.js";

export async function getArchiveByConcept(payload: ArchiveByConcept) {
    const { records } = await driver.executeQuery(
        query,
        {
            conceptIdList: payload.includeEquivalent
                ? await resolveEquivalentConceptIdList([payload.conceptId])
                : [payload.conceptId],
            showDeleted: payload.showDeleted,
        },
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
