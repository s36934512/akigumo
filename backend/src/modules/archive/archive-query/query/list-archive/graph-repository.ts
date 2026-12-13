import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import { getArchiveStructureCypher } from "./cypher.js";
import type { ArchiveStructureQuery } from "./input.js";
import { toArchiveLabel } from "./mapper.js";
import { createArchiveQueryRevision } from "./revision.js";
import { createArchiveSortPlan } from "./sort-plan.js";

function mapCursorValue(value: unknown): string {
    if (value instanceof Date) {
        return value.toISOString();
    }

    if (typeof value === "string") {
        return value;
    }

    if (
        value !== null &&
        typeof value === "object" &&
        "toString" in value &&
        typeof value.toString === "function"
    ) {
        return value.toString();
    }

    throw new Error("Invalid archive cursor value.");
}

export async function findArchiveStructure(input: ArchiveStructureQuery) {
    const sortPlan = createArchiveSortPlan(input.sort);

    if (
        input.after &&
        input.after.valueList.length !== sortPlan.sortPlanList.length - 1
    ) {
        throw new Error("Invalid archive cursor sort values.");
    }

    const query = getArchiveStructureCypher({
        scope: input.scope,
        include: input.include,
        sortPlan,
    });

    const cursorParameterList = Object.fromEntries(
        sortPlan.sortPlanList
            .slice(0, -1)
            .map((_, index) => [
                `cursorValue${index}`,
                input.after?.valueList[index] ?? null,
            ]),
    );

    const { records } = await driver.executeQuery(
        query,
        {
            parentId:
                input.scope.type === "PARENT" ? input.scope.parentId : null,

            showDeleted: input.showDeleted,

            archiveType: input.archiveType.map((archiveType) =>
                toArchiveLabel(archiveType),
            ),

            search: input.search,

            fetchLimit: neo4j.int(input.pageSize + 1),

            hasCursor: input.after !== null,

            cursorId: input.after?.archiveId ?? null,

            ...cursorParameterList,
        },
        {
            database: "neo4j",
        },
    );

    if (records.length !== 1) {
        throw new Error("Invalid archive query result.");
    }

    const record = records[0];

    const total = z
        .int()
        .nonnegative()
        .parse(normalizeNeo4jInteger(record.get("total")));

    const revision = createArchiveQueryRevision({
        collectionRevision: record.get("collectionRevision"),
        archiveDataRevision: record.get("archiveDataRevision"),
    });

    const ArchiveStructureRecordSchema = z.object({
        archiveId: z.uuid(),
        position: z.string(),

        deletionId: z.uuid().nullable(),

        deletedAt: z.date().nullable(),

        cursorValueList: z.unknown().array(),

        ...(input.include.currentFile && {
            currentFileId: z.uuid().nullable(),
        }),

        ...(input.include.conceptList && {
            conceptList: z
                .object({
                    conceptId: z.uuid(),
                    type: z.string().nullable(),
                })
                .array(),
        }),

        ...(input.include.conceptCount && {
            conceptCount: z.unknown(),
        }),
    });

    const rawArchiveList = ArchiveStructureRecordSchema.array().parse(
        record.get("archiveList"),
    );

    const hasNextPage = rawArchiveList.length > input.pageSize;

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

    return {
        archiveList,
        total,
        hasNextPage,
        revision,
    };
}
