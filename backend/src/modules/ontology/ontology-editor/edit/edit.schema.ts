import { z } from "@hono/zod-openapi";

import { ConceptRegistryOpenapiSchema } from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const OntologyEditorSchema = ConceptRegistryOpenapiSchema.extend({
    id: z.uuid(),
    expectedStateId: z.uuid(),
});

export type OntologyEditor = z.infer<typeof OntologyEditorSchema>;

export const RequestSchema = OntologyEditorSchema;

export const ResponseSchema = WorkflowResponseSchema;
