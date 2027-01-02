import { prisma } from "#app/infrastructure/database/prisma.js";
import type { PaginationQuery } from "#app/shared/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";

import { getArchiveListById } from "../archive-by-id/archive-by-id.service.js";
import {
    getActiveDeletionIdList,
    getArchiveDeletionCount,
    getTrashChildrenFromGraph,
} from "./archive-trash.graph-repository.js";
import {
    QueryArchiveTrashTypeSchema,
    type TrashChildrenQuery,
} from "./archive-trash.schema.js";

const activeDeletionWhere = {
    restoredAt: null,
    permanentlyDeletedAt: null,
    itemList: { some: { resolvedAt: null } },
};

export async function getTrashRootList(payload: PaginationQuery) {
    const { page, pageSize } = payload;

    const where = {
        ...activeDeletionWhere,
        id: { in: await getActiveDeletionIdList() },
    };
    const [deletionList, total] = await prisma.$transaction([
        prisma.archiveDeletion.findMany({
            where,
            orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
            skip: (page - 1) * pageSize,
            take: pageSize,
            select: {
                id: true,
                parentType: true,
                parentId: true,
                deletedAt: true,
                itemList: {
                    where: {
                        resolvedAt: null,
                    },
                    select: {
                        archiveId: true,
                    },
                },
            },
        }),
        prisma.archiveDeletion.count({
            where,
        }),
    ]);

    const archiveIdList = uniqueArray(
        deletionList.flatMap((deletion) =>
            deletion.itemList.map((item) => item.archiveId),
        ),
    );

    const deletionIdList = deletionList.map((deletion) => deletion.id);

    const [archiveGraphInfoList, affectedArchiveCountList] = await Promise.all([
        archiveIdList.length > 0
            ? getArchiveListById(
                  archiveIdList.map((archiveId) => ({ archiveId })),
                  true,
              )
            : Promise.resolve([]),

        deletionIdList.length > 0
            ? getArchiveDeletionCount(deletionIdList)
            : Promise.resolve([]),
    ]);

    const archiveGraphInfoMap = new Map(
        archiveGraphInfoList.map((item) => [item.archive.id, item]),
    );

    const affectedArchiveCountMap = new Map(
        affectedArchiveCountList.map((item) => [
            item.deletionId,
            item.affectedArchiveCount,
        ]),
    );

    const resultList = deletionList.map((deletion) => {
        const selectedArchiveList = deletion.itemList.map(({ archiveId }) => {
            const graphInfo = archiveGraphInfoMap.get(archiveId);

            if (!graphInfo) {
                throw new Error(`Archive data is missing: ${archiveId}`);
            }

            return {
                archive: graphInfo.archive,
                currentFileId: graphInfo.currentFileId,
                conceptList: graphInfo.conceptList.map(
                    ({ conceptId, type }) => ({ conceptId, type }),
                ),
            };
        });

        const parent =
            deletion.parentType === "ROOT"
                ? {
                      type: "ROOT" as const,
                  }
                : (() => {
                      if (!deletion.parentId) {
                          throw new Error(
                              `Archive parent ID is missing: ${deletion.id}`,
                          );
                      }

                      return {
                          type: "ARCHIVE" as const,
                          archiveId: deletion.parentId,
                      };
                  })();

        return {
            id: deletion.id,
            parent,
            deletedAt: deletion.deletedAt,
            selectedArchiveList,
            affectedArchiveCount: affectedArchiveCountMap.get(deletion.id) ?? 0,
        };
    });

    const totalPage = Math.ceil(total / pageSize);

    return {
        type: QueryArchiveTrashTypeSchema.enum.TRASH,
        deletionList: resultList,
        pagination: {
            page,
            pageSize,
            total,
            totalPage,
            hasNextPage: page < totalPage,
        },
    };
}

export async function getTrashChildren(payload: TrashChildrenQuery) {
    const { deletionId, parentId, page, pageSize } = payload;

    const deletion = await prisma.archiveDeletion.findFirst({
        where: {
            id: deletionId,
            ...activeDeletionWhere,
        },
        select: {
            itemList: {
                where: {
                    resolvedAt: null,
                },
                select: {
                    archiveId: true,
                },
            },
        },
    });

    if (!deletion) {
        throw new Error("Archive deletion not found");
    }

    const selectedArchiveIdList = deletion.itemList.map(
        ({ archiveId }) => archiveId,
    );

    const { archiveIdList, total } = await getTrashChildrenFromGraph(
        deletionId,
        parentId,
        selectedArchiveIdList,
        page,
        pageSize,
    );

    const archiveGraphInfoList = await getArchiveListById(
        archiveIdList.map((archiveId) => ({ archiveId })),
        true,
    );

    const archiveGraphInfoMap = new Map(
        archiveGraphInfoList.map((item) => [item.archive.id, item]),
    );

    const archiveItemList = archiveIdList.map((archiveId) => {
        const graphInfo = archiveGraphInfoMap.get(archiveId);

        if (!graphInfo) {
            throw new Error(`Archive data is missing: ${archiveId}`);
        }

        return {
            archive: graphInfo.archive,
            currentFileId: graphInfo.currentFileId,
            conceptList: graphInfo.conceptList.map(({ conceptId, type }) => ({
                conceptId,
                type,
            })),
        };
    });

    const totalPage = Math.ceil(total / pageSize);

    return {
        type: QueryArchiveTrashTypeSchema.enum.TRASH_CHILDREN,
        archiveList: archiveItemList,
        pagination: {
            page,
            pageSize,
            total,
            totalPage,
            hasNextPage: page < totalPage,
        },
    };
}
