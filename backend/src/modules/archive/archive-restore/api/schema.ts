import { z } from "zod";

import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveRestoreSchema = z.object({
    deletionId: z.uuid(),
    excludedArchiveIdList: z.uuid().array().default([]),
});

export type ArchiveRestore = z.infer<typeof ArchiveRestoreSchema>;

export const ArchiveRestoreListSchema = ArchiveRestoreSchema.array()
    .min(1)
    .superRefine((itemList, ctx) => {
        const deletionIdList = itemList.map(({ deletionId }) => deletionId);

        if (new Set(deletionIdList).size !== deletionIdList.length) {
            ctx.addIssue({
                code: "custom",
                message: "Deletion ID must be unique.",
            });
        }
    });

export const RequestSchema = ArchiveRestoreListSchema;

export const ResponseSchema = WorkflowResponseSchema;
