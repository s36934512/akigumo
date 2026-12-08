import {
    ArchiveParentSchema,
    WorkflowResponseSchema,
} from "@akigumo/contracts";
import { z } from "zod";

export const RequestSchema = z
    .object({
        type: z.enum(["WORK", "SERIES", "COLLECTION"]),
        name: z.string().trim().min(1),
        parentList: z.array(ArchiveParentSchema).default([]),
    })
    .superRefine(({ parentList }, ctx) => {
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
