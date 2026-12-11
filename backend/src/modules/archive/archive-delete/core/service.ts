import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ArchiveParent } from "#app/modules/archive/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";

type CreateArchiveDeletionInput = {
    parent: ArchiveParent;
    archiveIdList: string[];
};

export async function createArchiveDeletion(input: CreateArchiveDeletionInput) {
    const archiveIdList = uniqueArray(input.archiveIdList);

    if (archiveIdList.length === 0) {
        throw new Error("Archive list cannot be empty.");
    }

    return prisma.$transaction(async (tx) => {
        const deletion = await tx.archiveDeletion.create({
            data: {
                parentType: input.parent.type,
                parentId:
                    input.parent.type === "ARCHIVE"
                        ? input.parent.archiveId
                        : null,
                itemList: {
                    create: archiveIdList.map((archiveId) => ({
                        archiveId,
                    })),
                },
            },
            select: {
                id: true,
            },
        });

        return {
            deletionId: deletion.id,
        };
    });
}
