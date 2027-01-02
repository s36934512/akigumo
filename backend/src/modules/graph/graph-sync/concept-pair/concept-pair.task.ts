import { z } from "zod";
import { ConceptCreatePayloadSchema } from "#app/modules/ontology/concept-create/concept-create.schema.js";
import { ConceptPairAssociationSchema } from "#app/modules/ontology/schema/association.js";
import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";
export const ontologyPairTask = defineGraphSyncTask(
    "ontology-pair",
    z.object({
        conceptPool: ConceptCreatePayloadSchema.shape.itemList.element.array(),
        pairAssociationList: ConceptPairAssociationSchema.extend({
            targetType: z.literal("CONCEPT"),
        })
            .array()
            .min(1),
    }),
    async ({ conceptPool, pairAssociationList }) =>
        buildGraphOperation("CONCEPT_PAIR", {
            conceptPool,
            taskList: pairAssociationList,
        }),
);
