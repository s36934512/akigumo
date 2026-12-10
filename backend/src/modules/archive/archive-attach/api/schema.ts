import { z } from "zod";

import {
    ArchiveIdListSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveAttachSchema = z.object({
    parent: ArchiveParentSchema,
    childArchiveIdList: ArchiveIdListSchema,
});

export type ArchiveAttach = z.infer<typeof ArchiveAttachSchema>;

export const RequestSchema = ArchiveAttachSchema;

export const ResponseSchema = WorkflowResponseSchema;
