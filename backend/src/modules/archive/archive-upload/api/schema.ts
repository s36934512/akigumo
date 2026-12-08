import {
    ArchiveParentSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const IntentFileSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    size: z.int().nonnegative(),
    metadata: z
        .record(z.string(), z.json())
        .optional()
        .openapi({
            type: "object",
            description:
                "警告，目前 @hono/zod-openapi@1.6.3 不支援 zod@4.6.5 的z.json()，需要自行覆蓋預設才能正常開啟swagger",
            example: {
                type: "object",
                description: "任意的 JSON 物件資料",
            },
        }),
});

export const RequestSchema = z.object({
    parent: ArchiveParentSchema,
    fileList: IntentFileSchema.array(),
});

export const ResponseSchema = WorkflowResponseSchema;

export const ArchiveUploadFinishedSchema = z.object({
    fileId: z.uuid(),
    uploadId: z.string(),
});
