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

const OntologyPairItemSchema = z.object({
    statement: StatementInputSchema,
    value: ConceptInputSchema.array().min(1),
});

export const OntologyPairSchema = z
    .object({
        targetId: z.uuid().openapi({
            description: "目標 Concept",
            example: "01a05759-5fea-766a-87ee-ca68fb72a6ca",
        }),
        retireStatementId: z
            .string()
            .regex(/^\d+(?:-\d+){0,2}$/)
            .optional()
            .openapi({
                description:
                    "編輯或移除時指定原 SUBJECT 的有效 Statement 版本。",
            }),
        removeValueIdList: z.array(z.uuid()).min(1).optional().openapi({
            description:
                "從指定版本移除的 VALUE ID。多值關聯必須明確指定，僅移除時 pairList 傳空陣列。",
        }),
        pairList: OntologyPairItemSchema.array(),
    })
    .refine((item) => !item.removeValueIdList || !!item.retireStatementId, {
        message: "移除 VALUE 必須指定原 Statement 版本",
        path: ["retireStatementId"],
    });

export type OntologyPair = z.infer<typeof OntologyPairSchema>;

export const RequestSchema = OntologyPairSchema.array().min(1);

export const ResponseSchema = WorkflowResponseSchema;
