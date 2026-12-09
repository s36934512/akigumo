import {
    ArchiveParentSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

import { ArchiveIdListSchema } from "../../schema/archive-id-list.js";

export const ArchiveReorderSchema = z.object({
    parent: ArchiveParentSchema,
    orderedArchiveIdList: ArchiveIdListSchema,
});

export const RequestSchema = ArchiveReorderSchema;

export const ResponseSchema = WorkflowResponseSchema;
