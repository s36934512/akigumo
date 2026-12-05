import { z } from "zod";

import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

const PayloadSchema = z
    .object({
        parent: z.discriminatedUnion("type", [
            z.object({
                type: z.literal("ROOT"),
            }),
            z.object({
                type: z.literal("ARCHIVE"),
                archiveId: z.uuid(),
            }),
        ]),
        childArchiveIdList: z.uuid().array().min(1),
    })
    .refine(
        ({ childArchiveIdList }) =>
            new Set(childArchiveIdList).size === childArchiveIdList.length,
        "Archive ID 不可重複",
    );

export const archiveAttachTask = defineGraphSyncTask({
    name: "archive-attach",
    schema: PayloadSchema,
    execute: async ({ parent, childArchiveIdList }) => {
        return buildGraphOperation("CONTAINS_POSITION", {
            action: "APPEND_BATCH",
            parentType: parent.type,
            ...(parent.type === "ARCHIVE"
                ? { parentId: parent.archiveId }
                : {}),
            childIdList: childArchiveIdList,
        });
    },
});
