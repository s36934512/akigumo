import { HTTPException } from "hono/http-exception";

import type { ListArchiveQuery } from "../../contracts/query/list-archive.js";
import {
    createArchiveQueryHash,
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "./cursor.js";
import { findArchiveStructure } from "./graph-repository.js";
import { findArchiveByIdList } from "./repository.js";
import { assertArchiveQueryRevision } from "./revision.js";

export async function listArchive(query: ListArchiveQuery) {
    // 1. Query Hash
    const queryHash = createArchiveQueryHash(query);

    // 2. Decode Cursor
    const cursorPayload = query.cursor
        ? decodeArchiveCursor(query.cursor, queryHash)
        : null;

    // 3. Neo4j Query
    const structure = await findArchiveStructure({
        scope: query.scope,
        showDeleted: query.showDeleted,
        archiveType: query.archiveType,
        search: query.search,
        sort: query.sort,
        pageSize: query.pageSize,
        include: query.include,

        after: cursorPayload?.after ?? null,

        // 首頁才需要計算 Total。
        includeTotal: cursorPayload === null,
    });

    // 4. Validate Revision
    if (cursorPayload) {
        assertArchiveQueryRevision(cursorPayload.revision, structure.revision);
    }

    // 5. Resolve Total
    const total = cursorPayload ? cursorPayload.total : structure.total;

    if (total === null) {
        throw new Error("Archive query did not return the required total.");
    }

    // 6. PostgreSQL Hydration
    const idList = structure.archiveList.map((item) => item.id);

    const archiveModelList = await findArchiveByIdList(idList);

    const archiveMap = new Map(
        archiveModelList.map((archive) => [archive.id, archive]),
    );

    // 7. Validate Hydration
    const missingIdList = idList.filter((id) => !archiveMap.has(id));

    if (missingIdList.length > 0) {
        throw new HTTPException(503, {
            message: "ARCHIVE_PROJECTION_STALE",
        });
    }

    // 8. Restore Neo4j Ordering
    const archiveList = structure.archiveList.map((item) => {
        const archive = archiveMap.get(item.id);

        if (!archive) {
            throw new Error(`Archive hydration failed: ${item.id}`);
        }

        return {
            archive,

            placement: {
                parent:
                    query.scope.type === "PARENT"
                        ? {
                              type: "ARCHIVE" as const,
                              archiveId: query.scope.parentId,
                          }
                        : {
                              type: "ROOT" as const,
                          },

                position: item.position,

                deletionId: item.deletionId,

                deletedAt: item.deletedAt,
            },

            ...(query.include.currentFile && {
                currentFileId: item.currentFileId ?? null,
            }),

            ...(query.include.conceptList && {
                conceptList: item.conceptList ?? [],
            }),

            ...(query.include.conceptCount && {
                conceptCount: item.conceptCount ?? 0,
            }),
        };
    });

    // 9. Create Next Cursor
    const lastItem = structure.archiveList.at(-1);

    const nextCursor =
        structure.hasNextPage && lastItem
            ? encodeArchiveCursor({
                  queryHash,

                  revision: structure.revision,

                  after: {
                      archiveId: lastItem.id,
                      valueList: lastItem.cursorValueList,
                  },

                  total,
              })
            : null;

    // 10. Response
    return {
        archiveList,

        pagination: {
            total,
            pageSize: query.pageSize,
            nextCursor,
            hasNextPage: nextCursor !== null,
        },
    };
}
