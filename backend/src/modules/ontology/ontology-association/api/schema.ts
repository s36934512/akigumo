import {
    ConceptAssociationSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const OntologyAssociationSchema = z.object({
    conceptId: z.uuid(),
    ...ConceptAssociationSchema.shape,
});

export type OntologyAssociation = z.infer<typeof OntologyAssociationSchema>;

export const RequestSchema = OntologyAssociationSchema.array();

export const ResponseSchema = WorkflowResponseSchema;
