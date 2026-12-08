import {
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

const ConceptRegistryEditSchema = z.object({
    id: z.uuid(),
    registry: ConceptRegistrySchema.extend({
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
    }),
});

export const OntologyEditorSchema = z.object({
    registryList: ConceptRegistryEditSchema.array()
        .min(1)
        .refine(
            (list) => new Set(list.map((item) => item.id)).size === list.length,
            { message: "Concept ID 不可重複" },
        ),
});

export type OntologyEditor = z.infer<typeof OntologyEditorSchema>;

export const RequestSchema = OntologyEditorSchema;

export const ResponseSchema = WorkflowResponseSchema;
