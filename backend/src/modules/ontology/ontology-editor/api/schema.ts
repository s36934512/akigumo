import {
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const OntologyEditorSchema = ConceptRegistrySchema.extend({
    id: z.uuid(),
    metadata: z
        .json()
        .optional()
        .openapi({
            type: ["string", "number", "boolean", "object", "array", "null"],
            description: "Arbitrary JSON value",
        }),
});

export type OntologyEditor = z.infer<typeof OntologyEditorSchema>;

export const RequestSchema = OntologyEditorSchema;

export const RequestBatchSchema = OntologyEditorSchema.array()
    .min(1)
    .refine(
        (list) => new Set(list.map((item) => item.id)).size === list.length,
        { message: "Concept ID 不可重複" },
    );

export const ResponseSchema = WorkflowResponseSchema;
