import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";
import {
    buildConceptPoolTask,
    EntrySchema,
} from "../factory/concept-association.js";

const PayloadSchema = EntrySchema;

export const conceptAssociationTask = defineGraphSyncTask({
    name: "concept-association",
    schema: PayloadSchema,
    execute: async (payload) => {
        const { conceptPool, associationList } = payload;

        return buildGraphOperation("CONCEPT_ASSOCIATION", {
            conceptPool: conceptPool.map((task) => buildConceptPoolTask(task)),
            taskList: associationList,
        });
    },
});
