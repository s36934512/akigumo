import { ArchiveReorderSchema } from "#app/modules/archive/archive-reorder/archive-reorder.schema.js";

import { buildGraphOperation } from "../core/operation.js";
import { defineGraphSyncTask } from "../core/task.js";

export const archiveReorderTask = defineGraphSyncTask({
    name: "archive-reorder",
    schema: ArchiveReorderSchema,
    execute: async ({
        parent,
        orderedArchiveIdList,
        expectedCollectionRevision,
    }) => {
        return buildGraphOperation("CONTAINS_POSITION", {
            action: "REORDER_BATCH",
            parentType: parent.type,
            ...(parent.type === "ARCHIVE"
                ? { parentId: parent.archiveId }
                : {}),
            orderedChildIdList: orderedArchiveIdList,
            expectedCollectionRevision,
        });
    },
});
