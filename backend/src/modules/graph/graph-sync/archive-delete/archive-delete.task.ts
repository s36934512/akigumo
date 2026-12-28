import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

const PayloadSchema = z.uuid();

export const archiveDeleteTask = defineGraphSyncTask({
    name: "archive-delete",
    schema: PayloadSchema,
    execute: async (deletionId) => {
        const deletion = await prisma.archiveDeletion.findUniqueOrThrow({
            where: {
                id: deletionId,
            },
            include: {
                itemList: {
                    select: {
                        archiveId: true,
                    },
                },
            },
        });

        return buildGraphOperation("ARCHIVE_DELETE", {
            deletionId: deletion.id,
            parent: {
                type: deletion.parentType,
                ...(deletion.parentType === "ARCHIVE"
                    ? { archiveId: deletion.parentId }
                    : {}),
            },
            archiveIdList: deletion.itemList.map(({ archiveId }) => archiveId),
        });
    },
});
