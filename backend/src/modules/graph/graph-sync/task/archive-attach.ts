import { RequestSchema } from "#app/modules/archive/archive-attach/attach/attach.schema.js";
import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

export const archiveAttachTask = defineGraphSyncTask({
    name: "archive-attach",
    schema: RequestSchema,
    execute: async (payload) =>
        buildGraphOperation("CONTAINS_POSITION", {
            action: "ATTACH",
            ...payload,
        }),
});
