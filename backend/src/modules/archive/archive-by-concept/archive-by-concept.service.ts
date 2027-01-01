import { HTTPException } from "hono/http-exception";
import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { resolveEquivalentConceptIdList } from "#app/modules/ontology/ontology-equivalence/read/read.service.js";
import { uniqueArray } from "#app/utils/array.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import { query } from "./archive-by-concept.cypher.js";
import {
    type ArchiveByConcept,
    ResponseSchema,
} from "./archive-by-concept.schema.js";

const archiveReferenceSchema = z.object({
    archiveId: z.uuid(),
    stateIdList: z.uuid().array(),
});

export async function getArchiveByConcept(payload: ArchiveByConcept) {
    const { conceptId, includeEquivalent, page, pageSize } = payload;

    const conceptIdList = includeEquivalent
        ? await resolveEquivalentConceptIdList([conceptId])
        : [conceptId];

    const offset = (page - 1) * pageSize;

    const { records } = await driver.executeQuery(
        query,
        {
            conceptIdList,
            offset: neo4j.int(offset),
            end: neo4j.int(offset + pageSize),
        },
        { database: "neo4j" },
    );

    const [record] = records;

    if (records.length !== 1 || !record) {
        throw new Error("Unexpected archive-by-concept query result");
    }

    const total = normalizeNeo4jInteger(record.get("total"));
    const pagination = { total, page, pageSize };

    const archiveReferenceList = archiveReferenceSchema
        .array()
        .parse(record.get("archiveList"))
        .map(({ archiveId, stateIdList }) => {
            const [stateId] = stateIdList;

            if (stateIdList.length !== 1 || !stateId) {
                throw new HTTPException(503, {
                    message: "ARCHIVE_PROJECTION_STALE",
                });
            }

            return { archiveId, stateId };
        });

    if (archiveReferenceList.length === 0) {
        return ResponseSchema.parse({
            archiveList: [],
            pagination,
        });
    }

    const stateIdList = uniqueArray(
        archiveReferenceList.map(({ stateId }) => stateId),
    );

    const stateList = await prisma.entityState.findMany({
        where: {
            id: { in: stateIdList },
        },
        select: {
            id: true,
            name: true,
        },
    });

    const stateMap = new Map(stateList.map((state) => [state.id, state]));

    const archiveList = archiveReferenceList.map(({ archiveId, stateId }) => {
        const state = stateMap.get(stateId);

        if (!state) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        return {
            id: archiveId,
            name: state.name,
        };
    });

    return ResponseSchema.parse({
        archiveList,
        pagination,
    });
}
