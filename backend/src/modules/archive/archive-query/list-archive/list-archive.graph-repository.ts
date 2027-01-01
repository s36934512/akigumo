import { HTTPException } from "hono/http-exception";
import neo4j, { type ManagedTransaction } from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { ArchiveConceptReferenceSchema } from "#app/modules/archive/schema/index.js";
import { resolveEquivalentConceptMap } from "#app/modules/ontology/ontology-equivalence/read/read.service.js";
import { uniqueArray } from "#app/utils/array.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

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
import { createArchiveSortPlan } from "./list-archive.sort-plan.js";

export const ArchiveStructureSchema = z.object({
    archiveId: z.uuid(),
    stateId: z.uuid(),

    type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),

    createdAt: z.preprocess(
        (value) => (neo4j.isDateTime(value) ? value.toStandardDate() : value),
        z.date(),
    ),

    placementId: z.uuid(),
    position: z.string().min(1),

    currentFileId: z.uuid().nullable(),

    conceptList: ArchiveConceptReferenceSchema.array(),
});

const ArchiveStructureRecordSchema = ArchiveStructureSchema.extend({
    cursorValueList: z
        .preprocess(
            (value) => (neo4j.isDateTime(value) ? value.toString() : value),
            z.string().nullable(),
        )
        .array(),
});

export type ArchiveStructure = z.output<typeof ArchiveStructureSchema>;

async function expandConceptFilter(
    tx: ManagedTransaction,
    {
        conceptFilter,
        includeEquivalent,
    }: Pick<ListArchiveQuery, "conceptFilter" | "includeEquivalent">,
) {
    const seedList = uniqueArray(Object.values(conceptFilter ?? {}).flat());

    const memberMap =
        includeEquivalent && seedList.length
            ? await resolveEquivalentConceptMap(seedList, tx)
            : null;

    const expand = (id: string) => [...(memberMap?.get(id) ?? [id])].sort();

    return {
        and: (conceptFilter?.and ?? []).map(expand),
        or: (conceptFilter?.or ?? []).map(expand),
        not: (conceptFilter?.not ?? []).map(expand),
    };
}

export async function findArchiveStructure(query: ListArchiveQuery) {
    const session = driver.session({
        database: "neo4j",
    });

    try {
        return await session.executeRead(async (tx) => {
            const revision = await readArchiveRevision(tx);

            const conditionMap = await expandConceptFilter(tx, query);

            const queryHash = createArchiveQueryHash(query);

            const cursor =
                query.cursor === null
                    ? null
                    : decodeArchiveCursor(query.cursor, queryHash);

            if (cursor) {
                assertArchiveQueryRevision(cursor.revision, revision);
            }

            const direction = cursor?.direction ?? "NEXT";

            const sortPlan = createArchiveSortPlan(query.sort, direction);

            const valueList = cursor?.position.valueList;

            if (
                valueList &&
                (valueList.length !== sortPlan.cursorProjectionList.length ||
                    valueList.some((value, index) => {
                        const item = sortPlan.sortPlanList[index];

                        if (!item) {
                            return true;
                        }

                        if (value === null) {
                            return !item.nullable;
                        }

                        if (
                            item.field === "createdAt" ||
                            item.field === "updatedAt"
                        ) {
                            return !z.iso
                                .datetime({ offset: true })
                                .safeParse(value).success;
                        }

                        if (item.field === "position") {
                            return value.length === 0;
                        }

                        return false;
                    }))
            ) {
                throw new HTTPException(400, {
                    message: "INVALID_CURSOR",
                });
            }

            const cursorParameterMap = cursor
                ? Object.fromEntries(
                      cursor.position.valueList.map((value, index) => [
                          `cursorValue${index}`,
                          value,
                      ]),
                  )
                : {};

            const result = await tx.run(
                getArchiveStructureCypher(query, sortPlan, cursor === null),
                {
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
                },
            );

            assertArchiveQueryRevision(revision, await readArchiveRevision(tx));

            if (result.records.length === 0) {
                if (query.scope.type === "ROOT") {
                    throw new Error("Archive root not found.");
                }

                throw new HTTPException(cursor ? 409 : 404, {
                    message: cursor ? "CURSOR_STALE" : "ARCHIVE_NOT_FOUND",
                });
            }

            const [record] = result.records;

            if (result.records.length !== 1 || !record) {
                throw new Error("Invalid archive query result.");
            }

            const parsed = ArchiveStructureRecordSchema.array().safeParse(
                record.get("archiveList"),
            );

            if (!parsed.success) {
                throw new HTTPException(503, {
                    message: "ARCHIVE_PROJECTION_STALE",
                });
            }

            const total =
                cursor?.total ??
                z
                    .int()
                    .nonnegative()
                    .parse(normalizeNeo4jInteger(record.get("total")));

            const hasMore = parsed.data.length > query.pageSize;

            const archiveList = parsed.data.slice(0, query.pageSize);

            const hasBoundary = cursor !== null && archiveList.length > 0;

            const reversePage = direction === "PREVIOUS";

            if (reversePage) {
                archiveList.reverse();
            }

            return {
                revision,
                queryHash,
                total,
                archiveList,

                hasNextPage: reversePage ? hasBoundary : hasMore,

                hasPreviousPage: reversePage ? hasMore : hasBoundary,
            };
        });
    } finally {
        await session.close();
    }
}
