import {
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const OntologyRegistrySchema = ConceptRegistrySchema.extend({
    metadata: z
        .json()
        .optional()
        .openapi({
            type: ["string", "number", "boolean", "object", "array", "null"],
            description: "Arbitrary JSON value",
        }),
}).array();

export const RequestSchema = OntologyRegistrySchema;

export const ResponseSchema = WorkflowResponseSchema;
