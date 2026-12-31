import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { ArchiveParent } from "#app/modules/archive/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";

import { findFileFormatMap } from "../../file-format.js";
import {
    type ArchiveCursorDirection,
    encodeArchiveCursor,
} from "./list-archive.cursor.js";
import {
    type ArchiveStructure,
    findArchiveStructure,
} from "./list-archive.graph-repository.js";
import { findEntityStateByIdList } from "./list-archive.repository.js";
import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import type { ListArchiveResultSchema } from "./list-archive.response-schema.js";

export async function listArchive(
    query: ListArchiveQuery,
): Promise<z.output<typeof ListArchiveResultSchema>> {
    const page = await findArchiveStructure(query);
    const { revision, queryHash, total } = page;

    const parent: ArchiveParent =
        query.scope.type === "ROOT"
            ? { type: "ROOT" }
            : {
                  type: "ARCHIVE",
                  archiveId: query.scope.parentId,
              };

    const archiveList = await hydrateArchiveList(
        page.archiveList,
        parent,
        query.include,
    );

    function cursor(direction: ArchiveCursorDirection) {
        const item = page.archiveList.at(direction === "NEXT" ? -1 : 0);

        return item
            ? encodeArchiveCursor({
                  direction,
                  revision,
                  queryHash,
                  total,
                  position: {
                      archiveId: item.archiveId,
                      valueList: item.cursorValueList,
                  },
              })
            : null;
    }

    const nextCursor = page.hasNextPage ? cursor("NEXT") : null;

    const previousCursor = page.hasPreviousPage ? cursor("PREVIOUS") : null;

    return {
        revision,
        archiveList,
        pagination: {
            total,
            pageSize: query.pageSize,
            nextCursor,
            previousCursor,
            hasNextPage: nextCursor !== null,
            hasPreviousPage: previousCursor !== null,
        },
    };
}

export async function hydrateArchiveList(
    structureList: ArchiveStructure[],
    parent: ArchiveParent,
    include: ListArchiveQuery["include"],
) {
    const stateIdList = uniqueArray(structureList.map((item) => item.stateId));

    const fileIdList = structureList
        .map((item) => item.currentFileId)
        .filter((id): id is string => id !== null);

    const [stateList, formatMap] = await Promise.all([
        findEntityStateByIdList(stateIdList),
        include.currentFileFormat ? findFileFormatMap(fileIdList) : undefined,
    ]);

    const stateMap = new Map(stateList.map((state) => [state.id, state]));

    return structureList.map((item) => {
        const state = stateMap.get(item.stateId);
        const currentFileId = item.currentFileId;

        const currentFileFormat = currentFileId
            ? (formatMap?.get(currentFileId) ?? null)
            : null;

        if (
            !state ||
            (include.currentFileFormat &&
                currentFileId !== null &&
                currentFileFormat === null)
        ) {
            throw new HTTPException(503, {
                message: "ARCHIVE_PROJECTION_STALE",
            });
        }

        return {
            archive: {
                id: item.archiveId,
                type: item.type,
                name: state.name,
                description: state.description,
                metadata: z.json().parse(state.metadata),
                createdAt: item.createdAt.toISOString(),
                updatedAt: state.createdAt.toISOString(),
            },
            placement: {
                placementId: item.placementId,
                parent,
                position: item.position,
            },
            ...(include.currentFile && {
                currentFileId,
            }),
            ...(include.currentFileFormat && {
                currentFileFormat,
            }),
            ...(include.conceptList && {
                conceptList: item.conceptList,
            }),
            ...(include.conceptCount && {
                conceptCount: new Set(item.conceptList.map((c) => c.conceptId))
                    .size,
            }),
        };
    });
}
