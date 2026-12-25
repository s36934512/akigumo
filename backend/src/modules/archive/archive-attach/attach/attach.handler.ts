import { createRouter } from "#app/infrastructure/http/router.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { createWorkflowStatusHandler } from "#app/workflow/status/handler.js";

import { route, statusRoute } from "./attach.route.js";
import { ARCHIVE_ATTACH } from "./attach.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/attach.machine.js";

export const archiveAttachRouter = createRouter().openapi(route, async (c) => {
    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_ATTACH,
        payload: c.req.valid("json"),
    });

    return c.json({ workflowId }, 202);
});

export const archiveAttachStatusRouter = createRouter().openapi(
    statusRoute,
    createWorkflowStatusHandler(WORKFLOW_TYPE),
);
