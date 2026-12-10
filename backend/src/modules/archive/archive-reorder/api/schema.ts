import { z } from "zod";

import {
    ArchiveIdListSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveReorderSchema = z.object({
    parent: ArchiveParentSchema,
    orderedArchiveIdList: ArchiveIdListSchema,
});

export const RequestSchema = ArchiveReorderSchema;

export const ResponseSchema = WorkflowResponseSchema;
