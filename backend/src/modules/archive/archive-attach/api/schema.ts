import {
    ArchiveParentSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

import { ArchiveIdListSchema } from "../../schema/archive-id-list.js";

export const ArchiveAttachSchema = z.object({
    parent: ArchiveParentSchema,
    childArchiveIdList: ArchiveIdListSchema,
});

export type ArchiveAttach = z.infer<typeof ArchiveAttachSchema>;

export const RequestSchema = ArchiveAttachSchema;

export const ResponseSchema = WorkflowResponseSchema;
