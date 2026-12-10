import { z } from "zod";

import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveRestoreSchema = z.object({
    deletionIdList: z.uuid().array().min(1),
});

export const RequestSchema = ArchiveRestoreSchema;

export const ResponseSchema = WorkflowResponseSchema;
