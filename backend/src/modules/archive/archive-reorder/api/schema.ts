import {
    ArchiveParentSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveReorderSchema = z.object({
    parent: ArchiveParentSchema,
    orderedArchiveIdList: z
        .array(z.uuid())
        .min(1)
        .refine(
            (idList) => new Set(idList).size === idList.length,
            "Archive ID 不可重複",
        ),
});

export const RequestSchema = ArchiveReorderSchema;

export const ResponseSchema = WorkflowResponseSchema;
