import { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";
import { ArchiveProjectionSchema } from "../shared/archive-projection.schema.js";

const PayloadSchema = z.object({
    archiveId: z.uuid(),
    parentList: ArchiveParentSchema.array().default([]),
});

export const archiveCreateTask = defineGraphSyncTask({
    name: "archive-create",
    schema: PayloadSchema,
    execute: async (payload) => {
        const { archiveId, parentList } = payload;

        const archive = await prisma.archive.findUnique({
            where: {
                id: archiveId,
            },
            select: {
                id: true,
                type: true,
                name: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!archive) {
            throw new Error("archive not found");
        }

        return buildGraphOperation("ARCHIVE_CREATE", {
            archiveId,
            archiveType: archive.type,
            archiveProps: ArchiveProjectionSchema.parse(archive),
            parentList,
        });
    },
});
