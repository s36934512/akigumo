import { z } from "zod";

import { ConceptIdListSchema } from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const OntologyDeleteSchema = z.object({
    conceptIdList: ConceptIdListSchema,
});

export const RequestSchema = OntologyDeleteSchema;

export const ResponseSchema = WorkflowResponseSchema;
