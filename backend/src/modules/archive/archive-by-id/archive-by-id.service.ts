import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { findCurrentFileFormatMap } from "#app/modules/archive/file-format.js";
import { uniqueArray } from "#app/utils/array.js";

import { query } from "./archive-by-id.cypher.js";
import {
    type ArchiveById,
    ArchiveByIdResponseSchema,
} from "./archive-by-id.schema.js";

export async function getArchiveListById(payload: ArchiveById[]) {
    const { records } = await driver.executeQuery(
        query,
        {
            archiveList: payload,
        },
        { database: "neo4j" },
    );

    const structureList = records.map((record) => ({
        archiveId: z.uuid().parse(record.get("archiveId")),
        currentFileId: z.uuid().nullable().parse(record.get("currentFileId")),
        versionList: ArchiveByIdResponseSchema.shape.versionList.parse(
            record.get("versionList"),
        ),
        conceptList: z
            .object({
                conceptId: z.uuid(),
                type: z.string().nullable(),
            })
            .array()
            .parse(record.get("conceptList")),
    }));

    const archiveIdList = structureList.map(({ archiveId }) => archiveId);

    const conceptIdList = uniqueArray(
        structureList.flatMap(({ conceptList }) =>
            conceptList.map(({ conceptId }) => conceptId),
        ),
    );

    const [archiveList, conceptList, fileFormatMap] = await Promise.all([
        prisma.archive.findMany({
            where: {
                id: { in: archiveIdList },
            },
        }),
        prisma.concept.findMany({
            where: {
                id: { in: conceptIdList },
            },
            omit: {
                systemMetadata: true,
            },
        }),
        findCurrentFileFormatMap(structureList),
    ]);

    const archiveMap = new Map(
        archiveList.map((archive) => [archive.id, archive]),
    );

    const conceptMap = new Map(
        conceptList.map((concept) => [concept.id, concept]),
    );

    return structureList.flatMap((structure) => {
        const archive = archiveMap.get(structure.archiveId);

        if (!archive) return [];

        return [
            {
                archive,
                currentFileId: structure.currentFileId,
                currentFileFormat: structure.currentFileId
                    ? fileFormatMap.get(structure.currentFileId)
                    : undefined,
                ...(archive.type === "FILE_CONTAINER"
                    ? { versionList: structure.versionList ?? [] }
                    : {}),
                conceptList: structure.conceptList.flatMap(
                    ({ conceptId, type }) => {
                        const concept = conceptMap.get(conceptId);

                        return concept ? [{ concept, type }] : [];
                    },
                ),
            },
        ];
    });
}
