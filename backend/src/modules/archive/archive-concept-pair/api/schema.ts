import { z } from "@hono/zod-openapi";

import { ConceptRegistryOpenapiSchema } from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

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
    ConceptRegistryOpenapiSchema,
]);

const ArchiveConceptPairItemSchema = z.object({
    statement: StatementInputSchema,
    value: ConceptInputSchema.array().min(1),
});

export const ArchiveConceptPairSchema = z.object({
    targetId: z.uuid().openapi({
        description: "目標 Concept",
        example: "01a05759-5fea-766a-87ee-ca68fb72a6ca",
    }),
    pairList: ArchiveConceptPairItemSchema.array(),
});

export type ArchiveConceptPair = z.infer<typeof ArchiveConceptPairSchema>;

export const RequestSchema = ArchiveConceptPairSchema.array();

export const ResponseSchema = WorkflowResponseSchema;
