import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { isVisibleArchive } from "#app/modules/graph/cypher/archive.js";
import { isVisibleConcept } from "#app/modules/graph/cypher/concept.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

import { toArchiveSearchDocument } from "../index/archive/archive-index.document.js";
import {
    deleteArchiveSearchDocument,
    upsertArchiveSearchDocument,
} from "../index/archive/archive-index.service.js";
import { toConceptSearchDocument } from "../index/ontology/ontology-index.document.js";
import {
    deleteConceptSearchDocument,
    upsertConceptSearchDocument,
} from "../index/ontology/ontology-index.service.js";

import type { SearchSyncRecord } from "./search-sync.worker.js";

const dateSchema = z.preprocess(
    (value) => (neo4j.isDateTime(value) ? value.toStandardDate() : value),
    z.date(),
);

const entityReferenceSchema = z.object({
    stateId: z.uuid(),
    createdAt: dateSchema,
});

const archiveReferenceSchema = entityReferenceSchema.extend({
    type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),
});

async function syncArchive(id: string): Promise<void> {
    const { records } = await driver.executeQuery(
        `
        MATCH (a:Archive {id:$id})-[h:HAS_STATE]->(s:EntityState)
        WHERE ${isVisibleArchive("a", "parent", "placement")}
            AND ${isCurrentState("h")}

        RETURN
            s.id AS stateId,
            a.createdAt AS createdAt,
            CASE
                WHEN a:FileContainer THEN "FILE_CONTAINER"
                ELSE "ARCHIVE"
            END AS type
        `,
        { id },
        { database: "neo4j" },
    );

    if (records.length === 0) {
        await deleteArchiveSearchDocument(id);
        return;
    }

    if (records.length !== 1) {
        throw new Error("INVALID_CURRENT_ARCHIVE_STATE");
    }

    const reference = archiveReferenceSchema.parse(records[0].toObject());

    const state = await prisma.entityState.findUniqueOrThrow({
        where: { id: reference.stateId },
    });

    await upsertArchiveSearchDocument(
        toArchiveSearchDocument({
            id,
            type: reference.type,
            name: state.name,
            description: state.description,
            createdAt: reference.createdAt,
            updatedAt: state.createdAt,
        }),
    );
}

async function syncConcept(id: string): Promise<void> {
    const { records } = await driver.executeQuery(
        `
        MATCH (c:Concept {id:$id})-[h:HAS_STATE]->(s:EntityState)
        WHERE ${isVisibleConcept("c", "currentState")}
            AND ${isCurrentState("h")}

        RETURN
            s.id AS stateId,
            c.createdAt AS createdAt
        `,
        { id },
        { database: "neo4j" },
    );

    if (records.length === 0) {
        await deleteConceptSearchDocument(id);
        return;
    }

    if (records.length !== 1) {
        throw new Error("INVALID_CURRENT_CONCEPT_STATE");
    }

    const reference = entityReferenceSchema.parse(records[0].toObject());

    const state = await prisma.entityState.findUniqueOrThrow({
        where: { id: reference.stateId },
    });

    await upsertConceptSearchDocument(
        toConceptSearchDocument({
            id,
            name: state.name,
            description: state.description,
            createdAt: reference.createdAt,
            updatedAt: state.createdAt,
        }),
    );
}

export async function syncSearchEntity(
    record: SearchSyncRecord,
): Promise<void> {
    switch (record.entityType) {
        case "ARCHIVE":
            return syncArchive(record.entityId);

        case "CONCEPT":
            return syncConcept(record.entityId);

        default:
            throw new Error("UNSUPPORTED_SEARCH_ENTITY");
    }
}
