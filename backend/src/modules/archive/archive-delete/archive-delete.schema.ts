import { z } from "@hono/zod-openapi";

import {
    ArchiveIdListSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveDeleteSchema = z.object({
    parent: ArchiveParentSchema,
    archiveIdList: ArchiveIdListSchema,
});

export const RequestSchema = ArchiveDeleteSchema;

export const ResponseSchema = WorkflowResponseSchema;
