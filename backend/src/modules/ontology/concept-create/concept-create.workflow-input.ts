import { defineEventContract } from "#app/contracts/workflow.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";

import { ConceptCreatePayloadSchema } from "./concept-create.schema.js";

export const CONCEPT_CREATE = "CONCEPT_CREATE";

export const conceptCreateWorkflowInputProcessor =
    createWorkflowInputProcessor(CONCEPT_CREATE);

export const ConceptCreateEvent = defineEventContract(CONCEPT_CREATE, [
    {
        code: "SUCCEEDED",
        dataSchema: ConceptCreatePayloadSchema,
    },
]);
