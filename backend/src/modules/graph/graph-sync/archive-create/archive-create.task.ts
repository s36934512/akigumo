import { ArchiveCreatePayloadSchema } from "#app/modules/archive/archive-create/archive-create.schema.js";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

export const archiveCreateTask = defineGraphSyncTask(
    "archive-create",
    ArchiveCreatePayloadSchema,
    async (payload) => buildGraphOperation("ARCHIVE_CREATE", payload),
);
