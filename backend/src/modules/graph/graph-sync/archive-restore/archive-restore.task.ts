import { z } from "zod";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

const ArchiveRestoreCommandSchema = z.object({
    deletionId: z.uuid(),
    parent: ArchiveParentSchema,
    excludedArchiveIdList: z.uuid().array(),
});

export const archiveRestoreTask = defineGraphSyncTask({
    name: "archive-restore",
    schema: ArchiveRestoreCommandSchema.array(),
    execute: async (payload) => {
        return buildGraphOperation("ARCHIVE_RESTORE", {
            itemList: payload,
        });
    },
});
