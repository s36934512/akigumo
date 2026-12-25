import { HTTPException } from "hono/http-exception";
import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import {
    getArchiveRevisionCypher,
    getArchiveStructureCypher,
} from "./list-archive.cypher.js";
import type { ArchiveStructureQuery } from "./list-archive.input.js";
import { toArchiveLabel } from "./list-archive.mapper.js";
import {
    assertArchiveQueryRevision,
    createArchiveQueryRevision,
} from "./list-archive.revision.js";
import { createArchiveSortPlan } from "./list-archive.sort-plan.js";

function mapCursorValue(value: unknown): string | null {
    if (value === null) return null;

    if (neo4j.isDateTime(value)) {
        return value.toString();
    }

    if (typeof value === "string") return value;

    throw new Error("Invalid archive cursor value.");
}

export async function findArchiveStructure(input: ArchiveStructureQuery) {
    const sortPlan = createArchiveSortPlan(input.sort, input.direction);
    const cursorValueList = input.cursorPosition?.valueList;

    if (
        cursorValueList &&
        (cursorValueList.length !== sortPlan.cursorProjectionList.length ||
            cursorValueList.some(
                (value, index) =>
                    value === null && !sortPlan.sortPlanList[index].nullable,
            ))
    ) {
        throw new HTTPException(400, { message: "INVALID_CURSOR" });
    }

    const query = getArchiveStructureCypher({
        scope: input.scope,
        include: input.include,
        includeTotal: input.includeTotal,
        sortPlan,
    });

    const cursorParameterMap = Object.fromEntries(
        sortPlan.sortPlanList
            .slice(0, -1)
            .map((_, index) => [
                `cursorValue${index}`,
                cursorValueList?.[index] ?? null,
            ]),
    );

    const parameterMap = {
        parentId: input.scope.type === "PARENT" ? input.scope.parentId : null,

        showDeleted: input.showDeleted,

        archiveType: input.archiveType.map((archiveType) =>
            toArchiveLabel(archiveType),
        ),

        conditionMap: input.conditionMap ?? { and: [], or: [], not: [] },
        search: input.search,

        fetchLimit: neo4j.int(input.pageSize + 1),

        hasCursor: input.cursorPosition !== null,

        cursorId: input.cursorPosition?.archiveId ?? null,

        ...cursorParameterMap,
    };
    const session = driver.session({ database: "neo4j" });
    const page = await session
        .executeRead(async (tx) => {
            // Read-committed isolation allows writes between count and page reads.
            async function readScopeRevision() {
                const result = await tx.run(
                    getArchiveRevisionCypher(input.scope),
                    {
                        parentId: parameterMap.parentId,
                    },
                );
                if (!result.records.length && input.cursorPosition) {
                    throw new HTTPException(409, { message: "CURSOR_STALE" });
                }
                if (result.records.length !== 1) {
                    throw new Error("Invalid archive query scope.");
                }
                const record = result.records[0];
                return createArchiveQueryRevision({
                    collectionRevision: record.get("collectionRevision"),
                    archiveDataRevision: record.get("archiveDataRevision"),
                });
            }

            const revision = await readScopeRevision();
            const result = await tx.run(query, parameterMap);
            assertArchiveQueryRevision(revision, await readScopeRevision());
            if (result.records.length !== 1) {
                throw new Error("Invalid archive query result.");
            }
            return { revision, record: result.records[0] };
        })
        .finally(() => session.close());
    const { record, revision } = page;
    const total = z
        .int()
        .nonnegative()
        .nullable()
        .parse(normalizeNeo4jInteger(record.get("total")));

    const ArchiveStructureRecordSchema = z.object({
        archiveId: z.uuid(),
        position: z.string(),

        deletionId: z.uuid().nullable(),

        deletedAt: z.preprocess(
            (value) =>
                neo4j.isDateTime(value) ? value.toStandardDate() : value,
            z.date().nullable(),
        ),

        cursorValueList: z.unknown().array(),

        currentFileId: z.uuid().nullable().optional(),
        conceptList: z
            .object({
                conceptId: z.uuid(),
                type: z.string().nullable(),
            })
            .array()
            .optional(),
        conceptCount: z.unknown().optional(),
    });

    const rawArchiveList = ArchiveStructureRecordSchema.array().parse(
        record.get("archiveList"),
    );

    const hasMore = rawArchiveList.length > input.pageSize;
    const reversePage = input.direction === "PREVIOUS";
    const hasBoundary =
        input.cursorPosition !== null && rawArchiveList.length > 0;

    const archiveList = rawArchiveList.slice(0, input.pageSize).map((item) => ({
        id: item.archiveId,

        position: item.position,

        deletionId: item.deletionId,

        deletedAt: item.deletedAt,

        cursorValueList: item.cursorValueList.map(mapCursorValue),

        ...(input.include.currentFile && {
            currentFileId: item.currentFileId ?? null,
        }),

        ...(input.include.conceptList && {
            conceptList: item.conceptList ?? [],
        }),

        ...(input.include.conceptCount && {
            conceptCount: z
                .int()
                .nonnegative()
                .parse(normalizeNeo4jInteger(item.conceptCount)),
        }),
    }));

    if (reversePage) archiveList.reverse();

    return {
        archiveList,
        total,
        hasNextPage: reversePage ? hasBoundary : hasMore,
        hasPreviousPage: reversePage ? hasMore : hasBoundary,
        revision,
    };
}
