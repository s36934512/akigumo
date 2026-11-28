import { z } from "zod";

import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

const PayloadSchema = z.uuid().array();

export const archiveRestoreTask = defineGraphSyncTask({
    name: "archive-restore",
    schema: PayloadSchema,
    execute: async (payload) => {
        const task = payload.map((id) => {
            return {
                archiveId: id,
            };
        });

        return buildGraphOperation("ARCHIVE_RESTORE", {
            itemList: task,
        });
    },
});
