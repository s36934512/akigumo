import {
    ConceptAssociationSchema,
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveConceptSchema = z.object({
    archiveId: z.uuid(),
    ...ConceptAssociationSchema.shape,
});

export type ArchiveConcept = z.infer<typeof ArchiveConceptSchema>;

export const RequestSchema = ArchiveConceptSchema.extend({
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
