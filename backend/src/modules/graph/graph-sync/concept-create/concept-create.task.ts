import { ConceptCreatePayloadSchema } from "#app/modules/ontology/concept-create/concept-create.schema.js";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

export const conceptCreateTask = defineGraphSyncTask(
    "concept-create",
    ConceptCreatePayloadSchema,
    async (payload) => buildGraphOperation("CONCEPT_CREATE", payload),
);
