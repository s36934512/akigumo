import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";

import { getArchiveStructureCypher } from "./cypher.js";
import { toArchiveLabel } from "./mapper.js";
import type { ArchiveStructureQuery } from "./schema.js";

function normalizeNeo4jInteger<T>(value: T): T | number {
    return neo4j.isInt(value) ? value.toNumber() : value;
}

export async function findArchiveStructure(input: ArchiveStructureQuery) {
    const query = getArchiveStructureCypher({
        scope: input.scope,
        include: input.include,
    });

    const { records } = await driver.executeQuery(
        query,
        {
            parentId:
                input.scope.type === "PARENT" ? input.scope.parentId : null,
            showDeleted: input.showDeleted,
            archiveType: input.archiveType.map((archiveType) =>
                toArchiveLabel(archiveType),
            ),
        },
        {
            database: "neo4j",
        },
    );

    return records.map((record) => ({
        id: z.uuid().parse(record.get("archiveId")),
        position: z.string().parse(record.get("position")),

        ...(input.include.currentFile && {
            currentFileId: z
                .uuid()
                .nullable()
                .parse(record.get("currentFileId")),
        }),

        ...(input.include.conceptList && {
            conceptList: z
                .array(
                    z.object({
                        conceptId: z.uuid(),
                        type: z.string().nullable(),
                    }),
                )
                .parse(record.get("conceptList")),
        }),

        ...(input.include.conceptCount && {
            conceptCount: z
                .number()
                .int()
                .nonnegative()
                .parse(normalizeNeo4jInteger(record.get("conceptCount"))),
        }),
    }));
}
