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
        orderedArchiveIdList: z.uuid().array().min(1),
    })
    .refine(
        ({ orderedArchiveIdList }) =>
            new Set(orderedArchiveIdList).size === orderedArchiveIdList.length,
        "Archive ID 不可重複",
    );

export const archiveReorderTask = defineGraphSyncTask({
    name: "archive-reorder",
    schema: PayloadSchema,
    execute: async ({ parent, orderedArchiveIdList }) => {
        return buildGraphOperation("CONTAINS_POSITION", {
            action: "REORDER_BATCH",
            parentType: parent.type,
            ...(parent.type === "ARCHIVE"
                ? { parentId: parent.archiveId }
                : {}),
            orderedChildIdList: orderedArchiveIdList,
        });
    },
});
