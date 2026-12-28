import { z } from "zod";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

const PayloadSchema = z.uuid().array().min(1);

export const conceptDeleteTask = defineGraphSyncTask({
    name: "concept-delete",
    schema: PayloadSchema,
    execute: async (payload) => {
        const task = payload.map((concept) => {
            return {
                conceptId: concept,
            };
        });

        return buildGraphOperation("CONCEPT_DELETE", {
            itemList: task,
        });
    },
});
