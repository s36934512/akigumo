import { HTTPException } from "hono/http-exception";

import { createRouter } from "#app/infrastructure/http/router.js";
import { getArchiveOrderList } from "#app/modules/archive/archive-order/archive-order.service.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { createWorkflowStatusHandler } from "#app/workflow/status/handler.js";

import { route, statusRoute } from "./archive-reorder.route.js";
import { ARCHIVE_REORDER } from "./archive-reorder.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-reorder.machine.js";

export const archiveReorderRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");
    const { collectionRevision, orderedChildIdList } =
        await getArchiveOrderList(payload);
    const requestedSet = new Set(payload.orderedArchiveIdList);

    if (
        (payload.expectedCollectionRevision !== undefined &&
            payload.expectedCollectionRevision !== collectionRevision) ||
        requestedSet.size !== orderedChildIdList.length ||
        orderedChildIdList.some((id) => !requestedSet.has(id))
    ) {
        throw new HTTPException(409, { message: "ARCHIVE_ORDER_STALE" });
    }

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_REORDER,
        // Older clients omit the revision. Still guard the queue-to-write interval.
        payload: { ...payload, expectedCollectionRevision: collectionRevision },
    });

    return c.json({ workflowId }, 202);
});

export const archiveReorderStatusRouter = createRouter().openapi(
    statusRoute,
    createWorkflowStatusHandler(WORKFLOW_TYPE),
);
