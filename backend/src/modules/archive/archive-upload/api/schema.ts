import { z } from "@hono/zod-openapi";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import {
    JsonValueSchema,
    WorkflowResponseSchema,
} from "#app/shared/schema/index.js";

export const IntentFileSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    size: z.int().nonnegative(),
    metadata: JsonValueSchema.optional(),
});

export const ArchiveUploadFinishedSchema = z.object({
    fileId: z.uuid(),
    uploadId: z.string(),
});

export const RequestSchema = z.object({
    parent: ArchiveParentSchema,
    fileList: IntentFileSchema.array(),
});

export const ResponseSchema = WorkflowResponseSchema;
