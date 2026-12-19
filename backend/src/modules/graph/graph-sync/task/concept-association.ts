import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";

import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

export const conceptAssociationTask = defineGraphSyncTask({
    name: "concept-association",
    schema: ConceptAssociationSyncSchema,
    execute: async ({ conceptPool, associationList }) =>
        buildGraphOperation("CONCEPT_ASSOCIATION", {
            conceptPool: conceptPool.map(({ id, name }) => ({
                conceptId: id,
                conceptProps: { name },
            })),
            taskList: associationList,
        }),
});
