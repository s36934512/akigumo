import { createRouter } from "#app/infrastructure/http/router.js";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { getArchiveCover } from "../archive-cover.service.js";
import { WORKFLOW_TYPE } from "../workflow/archive-cover.machine.js";
import { updateRoute } from "./update.route.js";

export const archiveCoverUpdateRouter = createRouter().openapi(
    updateRoute,
    async (c) => {
        const input = c.req.valid("json");

        const { candidateList } = await getArchiveCover(
            input.archiveId,
            input.orderedContainerIdList.length > 0,
        );

        const allowedSet = new Set(
            candidateList?.map((item) => item.containerId),
        );

        if (input.orderedContainerIdList.some((id) => !allowedSet.has(id)))
            return c.body(null, 400);

        const intent = createSyncIntentOutbox("archive-cover", input);
        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            ...intent,
        });

        return c.json({ workflowId }, 202);
    },
);
