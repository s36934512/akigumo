import { z } from "@hono/zod-openapi";

import {
    ConceptAssociationSchema,
    ConceptRegistryOpenapiSchema,
} from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const OntologyAssociationSchema = z.object({
    conceptId: z.uuid(),
    ...ConceptAssociationSchema.shape,
});

export type OntologyAssociation = z.infer<typeof OntologyAssociationSchema>;

export const RequestSchema = OntologyAssociationSchema.extend({
    newConceptList: ConceptRegistryOpenapiSchema.array(),
}).array();

export const ResponseSchema = WorkflowResponseSchema;
