import { prisma } from "#app/infrastructure/database/prisma.js";
import type { PaginationQuery } from "#app/shared/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";

import {
    QueryArchiveTrashTypeSchema,
    type TrashChildrenQuery,
} from "./archive-trash.schema.js";
import {
    getArchiveDeletionCount,
    getArchiveGraphInfo,
    getTrashChildrenFromGraph,
} from "./archive-trash.graph-repository.js";

const activeDeletionWhere = {
    restoredAt: null,
    permanentlyDeletedAt: null,
    itemList: { some: { resolvedAt: null } },
};

export async function getTrashRootList(payload: PaginationQuery) {
    const { page, pageSize } = payload;

    const [deletionList, total] = await prisma.$transaction([
        prisma.archiveDeletion.findMany({
            where: activeDeletionWhere,
            orderBy: { deletedAt: "desc" },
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
            where: activeDeletionWhere,
        }),
    ]);

    const archiveIdList = uniqueArray(
        deletionList.flatMap((deletion) =>
            deletion.itemList.map((item) => item.archiveId),
        ),
    );

    const deletionIdList = deletionList.map((deletion) => deletion.id);

    const [archiveList, archiveGraphInfoList, affectedArchiveCountList] =
        await Promise.all([
            archiveIdList.length > 0
                ? prisma.archive.findMany({
                      where: {
                          id: { in: archiveIdList },
                      },
                  })
                : Promise.resolve([]),

            archiveIdList.length > 0
                ? getArchiveGraphInfo(archiveIdList)
                : Promise.resolve([]),

            deletionIdList.length > 0
                ? getArchiveDeletionCount(deletionIdList)
                : Promise.resolve([]),
        ]);

    const archiveMap = new Map(
        archiveList.map((archive) => [archive.id, archive]),
    );

    const archiveGraphInfoMap = new Map(
        archiveGraphInfoList.map((item) => [item.archiveId, item]),
    );

    const affectedArchiveCountMap = new Map(
        affectedArchiveCountList.map((item) => [
            item.deletionId,
            item.affectedArchiveCount,
        ]),
    );

    const resultList = deletionList.map((deletion) => {
        const selectedArchiveList = deletion.itemList.map(({ archiveId }) => {
            const archive = archiveMap.get(archiveId);
            const graphInfo = archiveGraphInfoMap.get(archiveId);

            if (!archive || !graphInfo) {
                throw new Error(`Archive data is missing: ${archiveId}`);
            }

            return {
                archive,
                currentFileId: graphInfo.currentFileId,
                conceptList: graphInfo.conceptList,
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

    const [archiveList, archiveGraphInfoList] =
        archiveIdList.length > 0
            ? await Promise.all([
                  prisma.archive.findMany({
                      where: {
                          id: { in: archiveIdList },
                      },
                  }),
                  getArchiveGraphInfo(archiveIdList),
              ])
            : [[], []];

    const archiveMap = new Map(
        archiveList.map((archive) => [archive.id, archive]),
    );

    const archiveGraphInfoMap = new Map(
        archiveGraphInfoList.map((item) => [item.archiveId, item]),
    );

    const archiveItemList = archiveIdList.map((archiveId) => {
        const archive = archiveMap.get(archiveId);
        const graphInfo = archiveGraphInfoMap.get(archiveId);

        if (!archive || !graphInfo) {
            throw new Error(`Archive data is missing: ${archiveId}`);
        }

        return {
            archive,
            currentFileId: graphInfo.currentFileId,
            conceptList: graphInfo.conceptList,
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
