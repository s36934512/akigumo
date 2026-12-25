import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_DELETE } from "./archive-delete.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-delete.machine.js";
import { route } from "./archive-delete.route.js";

export const archiveDeleteRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_DELETE,
        payload,
    });

    return c.json({ workflowId }, 202);
});
