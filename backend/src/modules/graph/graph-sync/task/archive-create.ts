import { ArchivePlacementParentSchema } from "@akigumo/contracts";

import { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

const PayloadSchema = z.object({
    archiveId: z.uuid(),
    parentList: z.array(ArchivePlacementParentSchema).default([]),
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
            },
        });

        if (!archive) {
            throw new Error("archive not found");
        }

        return buildGraphOperation("ARCHIVE_CREATE", {
            archiveId,
            archiveType: archive.type,
            archiveProps: {
                name: archive.name,
            },
            parentList,
        });
    },
});
