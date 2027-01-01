import { HTTPException } from "hono/http-exception";
import neo4j from "neo4j-driver";
import { z } from "zod";

import { executeRead } from "#app/infrastructure/database/neo4j.js";
import { ArchiveConceptReferenceSchema } from "#app/modules/archive/schema/index.js";
import { expandConceptFilter } from "#app/modules/ontology/ontology-equivalence/read/concept-filter.js";
import { createCursorPage } from "#app/shared/cursor/index.js";
import {
    Neo4jDateSchema,
    Neo4jNonnegativeIntegerSchema,
} from "#app/shared/schema/neo4j.js";

import {
    createArchiveQueryHash,
    decodeArchiveCursor,
} from "./list-archive.cursor.js";
import { getArchiveStructureCypher } from "./list-archive.cypher.js";
import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import {
    assertArchiveQueryRevision,
    readArchiveRevision,
} from "./list-archive.revision.js";
import {
    createArchiveSortPlan,
    createCursorParameterMap,
    isValidArchiveCursorPosition,
} from "./list-archive.sort-plan.js";

export const ArchiveStructureSchema = z.object({
    archiveId: z.uuid(),
    stateId: z.uuid(),

    type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),

    createdAt: Neo4jDateSchema,

    placementId: z.uuid(),
    position: z.string().min(1),

    currentFileId: z.uuid().nullable(),

    conceptList: ArchiveConceptReferenceSchema.array(),
});

const ArchiveStructureRecordSchema = ArchiveStructureSchema.extend({
    cursorValueList: z.string().nullable().array(),
});

const ArchiveStructureRecordListSchema = ArchiveStructureRecordSchema.array();

export type ArchiveStructure = z.output<typeof ArchiveStructureSchema>;

export async function findArchiveStructure(query: ListArchiveQuery) {
    const queryHash = createArchiveQueryHash(query);

    const cursor =
        query.cursor === null
            ? null
            : decodeArchiveCursor(query.cursor, queryHash);

    const direction = cursor?.direction ?? "NEXT";

    const sortPlan = createArchiveSortPlan(query.sort, direction);

    if (
        cursor &&
        !isValidArchiveCursorPosition(sortPlan, cursor.position.valueList)
    ) {
        throw new HTTPException(400, {
            message: "INVALID_CURSOR",
        });
    }

    const cursorParameterMap = cursor
        ? createCursorParameterMap(cursor.position.valueList)
        : {};

    const cypher = getArchiveStructureCypher(query, sortPlan, cursor === null);

    return executeRead(async (tx) => {
        const revision = await readArchiveRevision(tx);

        if (cursor) {
            assertArchiveQueryRevision(cursor.revision, revision);
        }

        const conditionMap = await expandConceptFilter(
            tx,
            query.conceptFilter,
            query.includeEquivalent,
        );

        const result = await tx.run(cypher, {
            ...(query.scope.type === "PARENT" && {
                parentId: query.scope.parentId,
            }),

            conditionMap,
            search: query.search,
            archiveType: query.archiveType,

            fetchLimit: neo4j.int(query.pageSize + 1),

            ...(cursor && {
                cursorId: cursor.position.archiveId,
                ...cursorParameterMap,
            }),
        });

        assertArchiveQueryRevision(revision, await readArchiveRevision(tx));

        if (result.records.length === 0) {
            if (query.scope.type === "ROOT") {
                throw new HTTPException(503, {
                    message: "ARCHIVE_PROJECTION_STALE",
                });
            }

            throw new HTTPException(cursor ? 409 : 404, {
                message: cursor ? "CURSOR_STALE" : "ARCHIVE_NOT_FOUND",
            });
        }

        const [record] = result.records;

        if (result.records.length !== 1 || !record) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        const parsed = ArchiveStructureRecordListSchema.safeParse(
            record.get("archiveList"),
        );

        if (!parsed.success) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
                cause: parsed.error,
            });
        }

        const structureList = parsed.data;

        if (
            structureList.some(
                (item) =>
                    !isValidArchiveCursorPosition(
                        sortPlan,
                        item.cursorValueList,
                    ),
            )
        ) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        let total: number;

        if (cursor) {
            total = cursor.total;
        } else {
            const parsedTotal = Neo4jNonnegativeIntegerSchema.safeParse(
                record.get("total"),
            );

            if (!parsedTotal.success) {
                throw new HTTPException(503, {
                    message: "ARCHIVE_PROJECTION_STALE",
                    cause: parsedTotal.error,
                });
            }

            total = parsedTotal.data;
        }

        const page = createCursorPage({
            itemList: structureList,
            pageSize: query.pageSize,
            direction,
            hasCursor: cursor !== null,
        });

        return {
            revision,
            queryHash,
            total,

            archiveList: page.itemList,

            hasNextPage: page.hasNextPage,
            hasPreviousPage: page.hasPreviousPage,
        };
    });
}
