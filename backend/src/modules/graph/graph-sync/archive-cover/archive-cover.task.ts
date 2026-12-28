import { z } from "zod";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

export const ArchiveCoverInputSchema = z.object({
    archiveId: z.uuid(),
    orderedContainerIdList: z
        .uuid()
        .array()
        .refine((list) => new Set(list).size === list.length, "封面不可重複"),
});

export const archiveCoverTask = defineGraphSyncTask({
    name: "archive-cover",
    schema: ArchiveCoverInputSchema,
    execute: async (input) => buildGraphOperation("ARCHIVE_COVER", input),
});
