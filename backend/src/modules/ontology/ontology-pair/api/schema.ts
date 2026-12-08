import {
    ConceptRegistrySchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

const ExistingConceptSchema = z.strictObject({
    id: z.uuid(),
});

const NewStatementSchema = z.strictObject({
    name: z.string().trim().min(1),
});

const StatementInputSchema = z.union([
    ExistingConceptSchema,
    NewStatementSchema,
]);

const ConceptInputSchema = z.union([
    ExistingConceptSchema,
    ConceptRegistrySchema.openapi({
        type: ["string", "number", "boolean", "object", "array", "null"],
        description: "Arbitrary JSON value",
    }),
]);

const OntologyPairItemSchema = z.object({
    statement: StatementInputSchema,
    value: ConceptInputSchema.array().min(1),
});

export const OntologyPairSchema = z.object({
    targetId: z.uuid().openapi({
        description: "目標 Concept",
        example: "01a05759-5fea-766a-87ee-ca68fb72a6ca",
    }),
    pairList: OntologyPairItemSchema.array(),
});

export type OntologyPair = z.infer<typeof OntologyPairSchema>;

export const RequestSchema = OntologyPairSchema.array();

export const ResponseSchema = WorkflowResponseSchema;
