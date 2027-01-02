import { prisma } from "#app/infrastructure/database/prisma.js";

import type { ArchiveRestore } from "./archive-restore.schema.js";
import type { ArchiveRestoreResult } from "./archive-restore.command-schema.js";

export async function restoreArchiveDeletion(itemList: ArchiveRestore[]) {
    return prisma.$transaction(async (tx) => {
        const commandList = [];

        for (const item of itemList) {
            const { deletionId, excludedArchiveIdList } = item;

            const deletion = await tx.archiveDeletion.findFirst({
                where: {
                    id: deletionId,
                    restoredAt: null,
                    permanentlyDeletedAt: null,
                },
                select: {
                    id: true,
                    parentType: true,
                    parentId: true,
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

            if (!deletion || deletion.itemList.length === 0) {
                throw new Error("ARCHIVE_DELETION_UNAVAILABLE");
            }

            commandList.push({
                deletionId: deletion.id,
                parent:
                    deletion.parentType === "ROOT"
                        ? { type: "ROOT" as const }
                        : {
                              type: "ARCHIVE" as const,
                              archiveId: deletion.parentId,
                          },
                excludedArchiveIdList,
            });
        }

        if (commandList.length === 0) {
            return [];
        }

        return commandList;
    });
}

export async function updateArchiveDeletion(
    resultList: ArchiveRestoreResult[],
) {
    return prisma.$transaction(async (tx) => {
        const resolvedAt = new Date();

        for (const result of resultList) {
            const { deletionId, remainingArchiveIdList } = result;

            await tx.archiveDeletionItem.updateMany({
                where: {
                    deletionId,
                    resolvedAt: null,
                    archiveId: {
                        notIn: remainingArchiveIdList,
                    },
                },
                data: {
                    resolvedAt,
                    resolution: "RESTORED",
                },
            });
            if (remainingArchiveIdList.length === 0) {
                await tx.archiveDeletion.updateMany({
                    where: {
                        id: deletionId,
                        restoredAt: null,
                        permanentlyDeletedAt: null,
                        itemList: { none: { resolvedAt: null } },
                    },
                    data: { restoredAt: resolvedAt },
                });
            }
        }

        return resultList.length;
    });
}
