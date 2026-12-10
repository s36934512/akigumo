import { z } from "zod";

import { ArchiveTypeSchema } from "#app/generated/zod/schemas/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const CreateArchiveInputSchema = z.object({
    type: ArchiveTypeSchema.exclude([ArchiveTypeSchema.enum.FILE_CONTAINER]),
    name: z.string().trim().min(1),
});

export type CreateArchiveInput = z.infer<typeof CreateArchiveInputSchema>;

export const RequestSchema = CreateArchiveInputSchema.extend({
    parentList: ArchiveParentSchema.array().default([]),
}).superRefine(({ parentList }, ctx) => {
    const hasRoot = parentList.some(({ type }) => type === "ROOT");

    if (hasRoot) {
        ctx.addIssue({
            code: "custom",
            message: "指定 Archive Parent 時不能同時加入 Root",
            path: ["parentList"],
        });
    }

    const archiveIds = parentList
        .filter((parent) => parent.type === "ARCHIVE")
        .map((parent) => parent.archiveId);

    if (new Set(archiveIds).size !== archiveIds.length) {
        ctx.addIssue({
            code: "custom",
            message: "不可重複指定相同的 Archive Parent",
            path: ["parentList"],
        });
    }
});

export const ResponseSchema = WorkflowResponseSchema;
