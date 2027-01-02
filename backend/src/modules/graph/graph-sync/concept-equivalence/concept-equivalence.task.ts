import { EquivalenceSchema } from "#app/modules/ontology/schema/equivalence.js";
import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

export const conceptEquivalenceTask = defineGraphSyncTask(
    "concept-equivalence",
    EquivalenceSchema,
    async (payload) => buildGraphOperation("CONCEPT_EQUIVALENCE", payload),
);
