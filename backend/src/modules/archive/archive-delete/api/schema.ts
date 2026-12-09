import { WorkflowResponseSchema } from "@akigumo/contracts";
import { z } from "@hono/zod-openapi";

import { ArchiveIdListSchema } from "../../schema/archive-id-list.js";

export const ArchiveDeleteSchema = z.object({
    archiveIdList: ArchiveIdListSchema,
});

export const RequestSchema = ArchiveDeleteSchema;

export const ResponseSchema = WorkflowResponseSchema;
