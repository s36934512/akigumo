import { HTTPException } from "hono/http-exception";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { findFileFormatMap } from "#app/modules/archive/file-format.js";
import { findConcept } from "#app/modules/ontology/ontology-resolver/ontology-resolver.repository.js";
import { findEntityStateMap } from "#app/shared/entity-state.repository.js";
import { uniqueArray } from "#app/utils/array.js";

import { ArchiveStructureSchema } from "../archive-query/list-archive/list-archive.graph-repository.js";
import { query } from "./archive-by-id.cypher.js";
import {
    type ArchiveById,
    ArchiveByIdResponseSchema,
    ResponseSchema,
} from "./archive-by-id.schema.js";

const DetailSchema = ArchiveStructureSchema.omit({
    placementId: true,
    position: true,
}).extend({
    versionList: ArchiveByIdResponseSchema.shape.versionList.unwrap(),
});

const DetailListSchema = DetailSchema.array();

export async function getArchiveListById(archiveList: ArchiveById[]) {
    if (archiveList.length === 0) {
        return [];
    }

    const archiveIdList = uniqueArray(
        archiveList.map(({ archiveId }) => archiveId),
    );

    const { records } = await driver.executeQuery(
        query,
        { archiveIdList },
        {
            database: "neo4j",
            routing: "READ",
        },
    );

    const parsed = DetailListSchema.safeParse(
        records.map((record) => record.toObject()),
    );

    if (!parsed.success) {
        throw new HTTPException(503, {
            message: "ARCHIVE_PROJECTION_STALE",
            cause: parsed.error,
        });
    }

    const structureList = parsed.data;

    if (
        new Set(structureList.map((item) => item.archiveId)).size !==
        structureList.length
    ) {
        throw new HTTPException(503, {
            message: "ARCHIVE_PROJECTION_STALE",
        });
    }

    if (structureList.length === 0) {
        return [];
    }

    const stateIdList = structureList.map((item) => item.stateId);

    const conceptIdList = uniqueArray(
        structureList.flatMap((item) =>
            item.conceptList.map((ref) => ref.conceptId),
        ),
    );

    const fileIdList = uniqueArray(
        structureList
            .map((item) => item.currentFileId)
            .filter((id): id is string => id !== null),
    );

    const [stateMap, conceptList, formatMap] = await Promise.all([
        findEntityStateMap(stateIdList),

        conceptIdList.length > 0 ? findConcept(conceptIdList) : [],

        findFileFormatMap(fileIdList),
    ]);

    const conceptMap = new Map(
        conceptList.map((concept) => [concept.id, concept]),
    );

    const result = structureList.map((item) => {
        const state = stateMap.get(item.stateId);

        if (!state) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        const currentFileId = item.currentFileId;

        const currentFileFormat = currentFileId
            ? (formatMap.get(currentFileId) ?? null)
            : null;

        if (currentFileId !== null && currentFileFormat === null) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        return {
            stateId: item.stateId,

            archive: {
                id: item.archiveId,
                type: item.type,

                name: state.name,
                description: state.description,
                metadata: state.metadata,

                createdAt: item.createdAt.toISOString(),
                updatedAt: state.createdAt.toISOString(),
            },

            currentFileId,
            currentFileFormat,

            ...(item.type === "FILE_CONTAINER" && {
                versionList: item.versionList,
            }),

            conceptList: item.conceptList.map((ref) => {
                const concept = conceptMap.get(ref.conceptId);

                if (!concept) {
                    throw new HTTPException(503, {
                        message: "CONCEPT_PROJECTION_STALE",
                    });
                }

                return {
                    ...ref,
                    concept,
                };
            }),
        };
    });

    const response = ResponseSchema.safeParse(result);

    if (!response.success) {
        throw new HTTPException(503, {
            message: "ARCHIVE_PROJECTION_STALE",
            cause: response.error,
        });
    }

    return response.data;
}
