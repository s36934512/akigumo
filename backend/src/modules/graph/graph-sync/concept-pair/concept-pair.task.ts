import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";
import { buildConceptPoolTask, EntrySchema } from "./concept-pair.factory.js";

const PayloadSchema = EntrySchema;

export const conceptPairTask = defineGraphSyncTask({
    name: "concept-pair",
    schema: PayloadSchema,
    execute: async (payload) => {
        const { conceptPool, pairAssociationList } = payload;

        return buildGraphOperation("CONCEPT_PAIR", {
            conceptPool: conceptPool.map((task) => buildConceptPoolTask(task)),
            taskList: pairAssociationList,
        });
    },
});
