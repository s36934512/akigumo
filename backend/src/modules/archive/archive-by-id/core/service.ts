import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

import type { ArchiveById } from "../api/schema.js";
import { query } from "./cypher.js";

export async function getArchiveById(payload: ArchiveById) {
    const { archiveId, showDeleted } = payload;

    const { records } = await driver.executeQuery(
        query,
        {
            archiveId,
            showDeleted,
        },
        { database: "neo4j" },
    );

    const record = records[0];

    if (!record) return null;

    const structure = {
        currentFileId: z.uuid().nullable().parse(record.get("currentFileId")),
        conceptList: z
            .object({
                conceptId: z.uuid(),
                type: z.string().nullable(),
            })
            .array()
            .parse(record.get("conceptList")),
    };

    const conceptTypeMap = new Map(
        structure.conceptList.map(({ conceptId, type }) => [conceptId, type]),
    );

    const [archive, concept] = await Promise.all([
        prisma.archive.findUnique({
            where: {
                id: archiveId,
            },
        }),
        prisma.concept.findMany({
            where: {
                id: {
                    in: structure.conceptList.map(({ conceptId }) => conceptId),
                },
            },
            omit: {
                systemMetadata: true,
            },
        }),
    ]);

    if (!archive) return null;

    return {
        archive,
        currentFileId: structure.currentFileId,
        conceptList: concept.map((concept) => ({
            concept,
            type: conceptTypeMap.get(concept.id) ?? null,
        })),
    };
}
