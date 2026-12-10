import { z } from "@hono/zod-openapi";

import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveConceptRemoveSchema = z.object({
    archiveId: z.uuid().openapi({
        description: "目標 Archive ID",
        example: "01a05759-5fea-766a-87ee-ca68fb72a6ca",
    }),
    conceptIdList: z.uuid().array().min(1).openapi({
        description: "欲移除關聯的 Concept ID 清單",
    }),
});

export const RequestSchema = ArchiveConceptRemoveSchema;

export const RequestBatchSchema = ArchiveConceptRemoveSchema.array().min(1);

export const ResponseSchema = WorkflowResponseSchema;
