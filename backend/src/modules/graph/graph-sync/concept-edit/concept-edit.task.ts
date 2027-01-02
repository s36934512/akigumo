import { z } from "zod";
import { StateProjectionSchema } from "#app/shared/entity-state.js";
import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

export const EditListSchema = StateProjectionSchema.extend({
    id: z.uuid(),
    expectedStateId: z.uuid(),
})
    .array()
    .min(1);
export const conceptEditTask = defineGraphSyncTask(
    "concept-edit",
    EditListSchema,
    async (itemList) => buildGraphOperation("CONCEPT_EDIT", { itemList }),
);
export const archiveEditTask = defineGraphSyncTask(
    "archive-edit",
    EditListSchema,
    async (itemList) => buildGraphOperation("ARCHIVE_EDIT", { itemList }),
);
