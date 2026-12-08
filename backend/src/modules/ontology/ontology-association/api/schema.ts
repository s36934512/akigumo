import {
    ConceptAssociationSchema,
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const OntologyAssociationSchema = z.object({
    conceptId: z.uuid(),
    ...ConceptAssociationSchema.shape,
});

export type OntologyAssociation = z.infer<typeof OntologyAssociationSchema>;

export const RequestSchema = OntologyAssociationSchema.extend({
    newConceptList: ConceptRegistrySchema.extend({
        metadata: z
            .json()
            .optional()
            .openapi({
                type: [
                    "string",
                    "number",
                    "boolean",
                    "object",
                    "array",
                    "null",
                ],
                description: "Arbitrary JSON value",
            }),
    }).array(),
}).array();

export const ResponseSchema = WorkflowResponseSchema;
