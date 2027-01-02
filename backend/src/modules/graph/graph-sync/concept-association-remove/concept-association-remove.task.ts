import { z } from "zod";

import { buildGraphOperation } from "../graph-sync.operation.js";
import { defineGraphSyncTask } from "../graph-sync.task.js";

const payloadSchema = z.object({
    request: z
        .object({
            targetId: z.uuid(),
            conceptIdList: z.uuid().array(),
        })
        .array()
        .min(1),
});

// export const conceptAssociationRemoveTask = defineGraphSyncTask({
    // name: "concept-association-remove",
    // schema: payloadSchema,
    // execute: async (payload) => {
        // const { request } = payload;

        // return buildGraphOperation("CONCEPT_ASSOCIATION_REMOVE", {
            // itemList: request,
        // });
    // },
// });
