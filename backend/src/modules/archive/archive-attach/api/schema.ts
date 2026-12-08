import {
    ArchiveParentSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveAttachSchema = z.object({
    parent: ArchiveParentSchema,
    childArchiveIdList: z
        .array(z.uuid())
        .min(1)
        .refine(
            (idList) => new Set(idList).size === idList.length,
            "Archive ID 不可重複",
        ),
});

export type ArchiveAttach = z.infer<typeof ArchiveAttachSchema>;

export const RequestSchema = ArchiveAttachSchema;

export const ResponseSchema = WorkflowResponseSchema;
