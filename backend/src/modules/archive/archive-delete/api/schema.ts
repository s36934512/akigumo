import { WorkflowResponseSchema } from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

export const ArchiveDeleteSchema = z.object({
    archiveIdList: z.array(z.uuid()).min(1),
});

export const RequestSchema = ArchiveDeleteSchema;

export const ResponseSchema = WorkflowResponseSchema;
