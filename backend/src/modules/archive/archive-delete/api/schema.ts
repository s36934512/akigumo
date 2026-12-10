import { z } from "@hono/zod-openapi";

import { ArchiveIdListSchema } from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveDeleteSchema = z.object({
    archiveIdList: ArchiveIdListSchema,
});

export const RequestSchema = ArchiveDeleteSchema;

export const ResponseSchema = WorkflowResponseSchema;
