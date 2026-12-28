import { HTTPException } from "hono/http-exception";

import { ArchiveModelSchema } from "#app/generated/zod/schemas/index.js";
import { findCurrentFileFormatMap } from "#app/modules/archive/file-format.js";
import type { ArchiveParent } from "#app/modules/archive/schema/index.js";
import { resolveEquivalentConceptMap } from "#app/modules/ontology/ontology-equivalence/read/read.service.js";

import {
    createArchiveQueryHash,
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "./list-archive.cursor.js";
import { findArchiveStructure } from "./list-archive.graph-repository.js";
import { findArchiveByIdList } from "./list-archive.repository.js";
import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import { assertArchiveQueryRevision } from "./list-archive.revision.js";

export async function expandConceptFilter({
    conceptFilter,
    includeEquivalent,
}: Pick<ListArchiveQuery, "conceptFilter" | "includeEquivalent">) {
    const seedList = Object.values(conceptFilter ?? {}).flat();
    const memberMap =
        includeEquivalent && seedList.length
            ? await resolveEquivalentConceptMap(seedList)
            : null;
    const expand = (id: string) => [...(memberMap?.get(id) ?? [id])].sort();
    return {
        and: (conceptFilter?.and ?? []).map(expand),
        or: (conceptFilter?.or ?? []).map(expand),
        not: (conceptFilter?.not ?? []).map(expand),
    };
}

export async function listArchive(query: ListArchiveQuery) {
    const conditionMap = await expandConceptFilter(query);
    // Query Hash
    const queryHash = createArchiveQueryHash(
        query,
        query.includeEquivalent ? conditionMap : undefined,
    );

    // Decode Cursor
    const cursorPayload =
        query.cursor !== null
            ? decodeArchiveCursor(query.cursor, queryHash)
            : null;

    // Neo4j Query
    const structure = await findArchiveStructure({
        conditionMap,
        scope: query.scope,
        showDeleted: query.showDeleted,
        archiveType: query.archiveType,
        search: query.search,
        sort: query.sort,
        pageSize: query.pageSize,
        include: query.include,

        direction: cursorPayload?.direction ?? "NEXT",
        cursorPosition: cursorPayload?.position ?? null,

        // 首頁才需要計算 Total。
        includeTotal: cursorPayload === null,
    });

    // Validate Revision
    if (cursorPayload) {
        assertArchiveQueryRevision(cursorPayload.revision, structure.revision);
    }

    // Resolve Total
    const total = cursorPayload ? cursorPayload.total : structure.total;

    if (total === null) {
        throw new Error("Archive query did not return the required total.");
    }

    const parent: ArchiveParent =
        query.scope.type === "PARENT"
            ? { type: "ARCHIVE", archiveId: query.scope.parentId }
            : { type: "ROOT" };
    const archiveList = await hydrateArchiveList(
        structure.archiveList.map((item) => ({ ...item, parent })),
        query.include,
    );

    // Create cursors from the displayed page
    const firstItem = structure.archiveList.at(0);
    const lastItem = structure.archiveList.at(-1);

    const nextCursor =
        structure.hasNextPage && lastItem
            ? encodeArchiveCursor({
                  queryHash,

                  revision: structure.revision,

                  direction: "NEXT",
                  position: {
                      archiveId: lastItem.id,
                      valueList: lastItem.cursorValueList,
                  },

                  total,
              })
            : null;

    const previousCursor =
        structure.hasPreviousPage && firstItem
            ? encodeArchiveCursor({
                  queryHash,
                  revision: structure.revision,
                  direction: "PREVIOUS",
                  position: {
                      archiveId: firstItem.id,
                      valueList: firstItem.cursorValueList,
                  },
                  total,
              })
            : null;

    return {
        archiveList,

        pagination: {
            total,
            pageSize: query.pageSize,
            nextCursor,
            previousCursor,
            hasPreviousPage: previousCursor !== null,
            hasNextPage: nextCursor !== null,
        },
    };
}

type ArchiveStructure = Omit<
    Awaited<ReturnType<typeof findArchiveStructure>>["archiveList"][number],
    "cursorValueList"
> & { parent: ArchiveParent };
export async function hydrateArchiveList(
    structureList: ArchiveStructure[],
    include: ListArchiveQuery["include"],
) {
    // PostgreSQL Hydration
    const idList = structureList.map((item) => item.id);

    const [archiveModelList, fileFormatMap] = await Promise.all([
        findArchiveByIdList(idList),
        findCurrentFileFormatMap(include.currentFile ? structureList : []),
    ]);

    const archiveMap = new Map(
        archiveModelList.map((archive) => [archive.id, archive]),
    );

    // Validate hydration in Neo4j order.
    return structureList.map((item) => {
        const archive = archiveMap.get(item.id);

        if (!archive || !ArchiveModelSchema.safeParse(archive).success) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        return {
            archive,

            placement: {
                parent: item.parent,
                position: item.position,

                deletionId: item.deletionId,

                deletedAt: item.deletedAt,
            },

            ...(include.currentFile && {
                currentFileId: item.currentFileId ?? null,
                currentFileFormat: item.currentFileId
                    ? fileFormatMap.get(item.currentFileId)
                    : undefined,
            }),

            ...(include.conceptList && {
                conceptList: item.conceptList ?? [],
            }),

            ...(include.conceptCount && {
                conceptCount: item.conceptCount ?? 0,
            }),
        };
    });
}
